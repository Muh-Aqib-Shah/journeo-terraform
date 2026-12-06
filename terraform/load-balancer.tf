resource "aws_security_group" "alb" {
  name_prefix = "journeo-alb-"
  vpc_id      = aws_vpc.journeo.id
}

resource "aws_security_group" "app" {
  name_prefix = "journeo-app-"
  vpc_id      = aws_vpc.journeo.id
}

resource "aws_vpc_security_group_ingress_rule" "tunnel_http" {
  security_group_id            = aws_security_group.alb.id
  referenced_security_group_id = aws_security_group.app.id
  ip_protocol                  = "tcp"
  from_port                    = 80
  to_port                      = 80
}

resource "aws_vpc_security_group_egress_rule" "alb_to_app" {
  security_group_id            = aws_security_group.alb.id
  referenced_security_group_id = aws_security_group.app.id
  ip_protocol                  = "tcp"
  from_port                    = 3000
  to_port                      = 3000
}

resource "aws_vpc_security_group_ingress_rule" "app_from_alb" {
  security_group_id            = aws_security_group.app.id
  referenced_security_group_id = aws_security_group.alb.id
  ip_protocol                  = "tcp"
  from_port                    = 3000
  to_port                      = 3000
}

resource "aws_lb" "journeo" {
  name_prefix        = "psa-"
  internal           = true
  load_balancer_type = "application"
  # Default 60 s. The containers keep idle connections open for 65 s
  # (KEEP_ALIVE_TIMEOUT in bootstrap.sh.tftpl), longer than this, so the load
  # balancer never reuses a connection the app has just closed (the old 502).
  idle_timeout    = 60
  security_groups = [aws_security_group.alb.id]
  subnets         = aws_subnet.lb[*].id
  depends_on      = [aws_internet_gateway.public]
}

resource "aws_lb_target_group" "journeo" {
  name_prefix = "psa-"
  port        = 3000
  protocol    = "HTTP"
  target_type = "instance"
  vpc_id      = aws_vpc.journeo.id

  health_check {
    path                = "/api/health"
    matcher             = "200"
    interval            = 15
    healthy_threshold   = 2
    unhealthy_threshold = 4
  }
}

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.journeo.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.journeo.arn
  }
}
