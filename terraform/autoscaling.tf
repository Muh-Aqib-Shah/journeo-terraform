resource "aws_launch_template" "journeo" {
  name_prefix            = "journeo-"
  image_id               = data.aws_ssm_parameter.al2023.value
  instance_type          = "t3.micro"
  vpc_security_group_ids = [aws_security_group.app.id]

  iam_instance_profile {
    name = aws_iam_instance_profile.app.name
  }

  user_data = base64encode(templatefile("${path.module}/bootstrap.sh.tftpl", {
    region     = var.region
    image      = "${data.aws_ecr_repository.app.repository_url}@${var.image_digest}"
    registry   = split("/", data.aws_ecr_repository.app.repository_url)[0]
    db_host    = aws_db_instance.journeo.address
    secret_arn = data.aws_secretsmanager_secret.runtime.arn
  }))

  metadata_options {
    http_tokens = "required"
  }

  monitoring {
    enabled = true
  }

  # Unlimited: servers added by scaling start with no CPU credits and would
  # otherwise be throttled to the 10% baseline as soon as they take load.
  # Bursting above baseline costs about US$0.05 per vCPU-hour.
  credit_specification {
    cpu_credits = "unlimited"
  }
}

resource "aws_autoscaling_group" "journeo" {
  name_prefix               = "journeo-"
  min_size                  = var.minimum_servers
  max_size                  = var.minimum_servers == 1 ? 1 : 4
  vpc_zone_identifier       = aws_subnet.web[*].id
  target_group_arns         = [aws_lb_target_group.journeo.arn]
  health_check_type         = "ELB"
  health_check_grace_period = 900
  # One-minute group metrics (free), so the console can graph servers over time.
  enabled_metrics = ["GroupDesiredCapacity", "GroupInServiceInstances", "GroupPendingInstances", "GroupTerminatingInstances", "GroupMinSize", "GroupMaxSize"]
  depends_on      = [aws_lb_listener.http, aws_iam_role_policy.runtime, aws_iam_role_policy_attachment.ssm, aws_vpc_security_group_egress_rule.app_https]

  launch_template {
    id      = aws_launch_template.journeo.id
    version = aws_launch_template.journeo.latest_version
  }

  instance_refresh {
    strategy = "Rolling"
    preferences {
      # Replace one server at a time so the site stays up during a rollout.
      min_healthy_percentage = 50
      instance_warmup        = 180
    }
  }

  tag {
    key                 = "Name"
    value               = "journeo-web"
    propagate_at_launch = true
  }
}

locals {
  cpu_scaling = {
    up   = { adjustment = 1, comparison = "GreaterThanOrEqualToThreshold", threshold = 70 }
    down = { adjustment = -1, comparison = "LessThanOrEqualToThreshold", threshold = 50 }
  }
}

resource "aws_autoscaling_policy" "cpu" {
  for_each               = local.cpu_scaling
  name                   = "journeo-scale-${each.key}"
  autoscaling_group_name = aws_autoscaling_group.journeo.name
  adjustment_type        = "ChangeInCapacity"
  scaling_adjustment     = each.value.adjustment
  cooldown               = 60
}

resource "aws_cloudwatch_metric_alarm" "cpu" {
  for_each            = local.cpu_scaling
  alarm_name          = "journeo-cpu-${each.key}"
  namespace           = "AWS/EC2"
  metric_name         = "CPUUtilization"
  dimensions          = { AutoScalingGroupName = aws_autoscaling_group.journeo.name }
  statistic           = "Average"
  period              = 120
  evaluation_periods  = 2
  comparison_operator = each.value.comparison
  threshold           = each.value.threshold
  treat_missing_data  = "missing"
  alarm_actions       = [aws_autoscaling_policy.cpu[each.key].arn]
}
