# Watches the Auto Scaling group during a load test and logs a CSV for the
# report: group CPU, desired and in-service servers, healthy load-balancer
# targets, and both alarm states. Run from the terraform folder; Ctrl+C stops,
# or -Minutes N stops it after N minutes.
param([int]$Seconds = 30, [int]$Minutes = 0, [switch]$Once)
$ErrorActionPreference = 'Stop'
$env:AWS_DEFAULT_REGION = 'ap-southeast-2'

$group = terraform output -raw autoscaling_group
$tg = aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names $group --query 'AutoScalingGroups[0].TargetGroupARNs[0]' --output text
New-Item -ItemType Directory -Force results | Out-Null
$csv = "results/scaling-$((Get-Date).ToUniversalTime().ToString('yyyyMMdd-HHmmss')).csv"
'utc_time,group_cpu_pct,desired,in_service,healthy_targets,cpu_up_alarm,cpu_down_alarm' | Set-Content -Encoding ascii $csv
Write-Host "Watching $group every $Seconds s. Log: $csv"
$stopAt = if ($Minutes -gt 0) { (Get-Date).AddMinutes($Minutes) } else { [datetime]::MaxValue }

while ($true) {
    $now = (Get-Date).ToUniversalTime()
    $asg = aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names $group `
        --query 'AutoScalingGroups[0].{d:DesiredCapacity,s:length(Instances[?LifecycleState==''InService''])}' --output json | ConvertFrom-Json
    $healthy = aws elbv2 describe-target-health --target-group-arn $tg `
        --query 'length(TargetHealthDescriptions[?TargetHealth.State==''healthy''])' --output text
    $states = @{}
    aws cloudwatch describe-alarms --alarm-names journeo-cpu-up journeo-cpu-down `
        --query 'MetricAlarms[].[AlarmName,StateValue]' --output text | ForEach-Object {
        $name, $state = $_ -split '\s+'; $states[$name] = $state
    }
    $cpu = aws cloudwatch get-metric-statistics --namespace AWS/EC2 --metric-name CPUUtilization `
        --dimensions "Name=AutoScalingGroupName,Value=$group" --period 60 --statistics Average `
        --start-time ($now.AddMinutes(-5).ToString('s') + 'Z') --end-time ($now.ToString('s') + 'Z') `
        --query 'sort_by(Datapoints,&Timestamp)[-1].Average' --output text
    $cpuText = if ($cpu -and $cpu -ne 'None') { '{0:N1}' -f [double]$cpu } else { '' }

    $line = '{0}  CPU {1,5}%  desired {2}  in service {3}  healthy {4}  up-alarm {5}  down-alarm {6}' -f `
        $now.ToString('HH:mm:ss'), $cpuText, $asg.d, $asg.s, $healthy, $states['journeo-cpu-up'], $states['journeo-cpu-down']
    Write-Host $line
    "$($now.ToString('s'))Z,$cpuText,$($asg.d),$($asg.s),$healthy,$($states['journeo-cpu-up']),$($states['journeo-cpu-down'])" |
        Add-Content -Encoding ascii $csv
    if ($Once -or (Get-Date) -ge $stopAt) { break }
    Start-Sleep -Seconds $Seconds
}
