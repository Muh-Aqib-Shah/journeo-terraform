# One CloudWatch dashboard that shows the whole scaling loop on a single
# screen: CPU against both thresholds, servers wanted versus serving, traffic,
# latency, errors, the database and the CloudFront edge. Free (CloudWatch
# includes three dashboards); open it with auto-refresh at 10 seconds.

locals {
  dash_region = var.region
  asg_name    = aws_autoscaling_group.journeo.name
  alb_suffix  = aws_lb.journeo.arn_suffix
  tg_suffix   = aws_lb_target_group.journeo.arn_suffix
  db_id       = aws_db_instance.journeo.identifier
}

resource "aws_cloudwatch_dashboard" "live" {
  dashboard_name = "journeo-live-scaling"
  dashboard_body = jsonencode({
    start          = "-PT30M"
    periodOverride = "inherit"
    widgets = [
      {
        type = "text", x = 0, y = 0, width = 14, height = 3
        properties = {
          markdown = "## Journeo: live auto scaling\nAdd a server when the group's average CPU stays at or above **70%** for two 2-minute periods; remove one when it stays at or below **50%**. Always between **2 and 4** servers, across two availability zones."
        }
      },
      {
        type = "alarm", x = 14, y = 0, width = 10, height = 3
        properties = {
          title  = "Scaling alarms"
          alarms = [aws_cloudwatch_metric_alarm.cpu["up"].arn, aws_cloudwatch_metric_alarm.cpu["down"].arn]
        }
      },
      {
        type = "metric", x = 0, y = 3, width = 12, height = 7
        properties = {
          title   = "1. Average CPU across all servers (%)"
          region  = local.dash_region
          view    = "timeSeries"
          stat    = "Average"
          period  = 60
          metrics = [["AWS/EC2", "CPUUtilization", "AutoScalingGroupName", local.asg_name, { label = "Group average CPU" }]]
          annotations = {
            horizontal = [
              { label = "Scale out at 70%", value = 70, color = "#d62728" },
              { label = "Scale in at 50%", value = 50, color = "#2ca02c" },
            ]
          }
          yAxis = { left = { min = 0, max = 100 } }
        }
      },
      {
        type = "metric", x = 12, y = 3, width = 12, height = 7
        properties = {
          title  = "2. Servers: wanted, running and healthy"
          region = local.dash_region
          view   = "timeSeries"
          period = 60
          metrics = [
            ["AWS/AutoScaling", "GroupDesiredCapacity", "AutoScalingGroupName", local.asg_name, { label = "Desired (what the alarms asked for)", stat = "Maximum" }],
            [".", "GroupInServiceInstances", ".", ".", { label = "In service (running)", stat = "Maximum" }],
            ["AWS/ApplicationELB", "HealthyHostCount", "TargetGroup", local.tg_suffix, "LoadBalancer", local.alb_suffix, { label = "Healthy behind the load balancer", stat = "Minimum" }],
          ]
          yAxis = { left = { min = 0, max = 5 } }
        }
      },
      {
        type = "metric", x = 0, y = 10, width = 8, height = 6
        properties = {
          title   = "3. Requests per minute (load balancer)"
          region  = local.dash_region
          stat    = "Sum"
          period  = 60
          metrics = [["AWS/ApplicationELB", "RequestCount", "LoadBalancer", local.alb_suffix, { label = "Requests" }]]
        }
      },
      {
        type = "metric", x = 8, y = 10, width = 8, height = 6
        properties = {
          title  = "4. Response time (seconds)"
          region = local.dash_region
          period = 60
          metrics = [
            ["AWS/ApplicationELB", "TargetResponseTime", "LoadBalancer", local.alb_suffix, { stat = "p50", label = "Median" }],
            ["...", { stat = "p95", label = "95th percentile" }],
          ]
        }
      },
      {
        type = "metric", x = 16, y = 10, width = 8, height = 6
        properties = {
          title   = "5. CPU per server (%)"
          region  = local.dash_region
          period  = 60
          metrics = [[{ id = "e1", expression = "SEARCH('{AWS/EC2,InstanceId} MetricName=\"CPUUtilization\"', 'Average', 60)" }]]
          yAxis   = { left = { min = 0, max = 100 } }
        }
      },
      {
        type = "metric", x = 0, y = 16, width = 8, height = 6
        properties = {
          title  = "6. Errors (HTTP 5xx; no data means none)"
          region = local.dash_region
          stat   = "Sum"
          period = 60
          metrics = [
            ["AWS/ApplicationELB", "HTTPCode_ELB_5XX_Count", "LoadBalancer", local.alb_suffix, { label = "From the load balancer" }],
            [".", "HTTPCode_Target_5XX_Count", ".", ".", { label = "From the servers" }],
          ]
        }
      },
      {
        type = "metric", x = 8, y = 16, width = 8, height = 6
        properties = {
          title  = "7. Database (RDS MySQL)"
          region = local.dash_region
          period = 60
          metrics = [
            ["AWS/RDS", "CPUUtilization", "DBInstanceIdentifier", local.db_id, { stat = "Average", label = "CPU %" }],
            [".", "DatabaseConnections", ".", ".", { stat = "Maximum", label = "Connections", yAxis = "right" }],
          ]
        }
      },
      {
        type = "metric", x = 16, y = 16, width = 8, height = 6
        properties = {
          title   = "8. CloudFront requests (edge, global)"
          region  = "us-east-1"
          stat    = "Sum"
          period  = 60
          metrics = [["AWS/CloudFront", "Requests", "Region", "Global", "DistributionId", aws_cloudfront_distribution.journeo.id, { label = "Requests" }]]
        }
      },
    ]
  })
}
