# Public HTTPS entry point. CloudFront reaches the internal load balancer
# through a VPC origin, so the load balancer keeps no public address and only
# CloudFront can talk to it. The default *.cloudfront.net certificate gives
# HTTPS without a domain of our own, which the app's secure cookies require.

resource "aws_cloudfront_vpc_origin" "alb" {
  vpc_origin_endpoint_config {
    name                   = "journeo-alb"
    arn                    = aws_lb.journeo.arn
    http_port              = 80
    https_port             = 443
    origin_protocol_policy = "http-only"

    origin_ssl_protocols {
      items    = ["TLSv1.2"]
      quantity = 1
    }
  }
}

# CloudFront creates this security group for its network interfaces when the
# VPC origin is created. Admitting it is narrower than admitting all CloudFront
# address ranges: only our distributions can use it.
data "aws_security_group" "cloudfront_vpc_origin" {
  vpc_id = aws_vpc.journeo.id
  filter {
    name   = "group-name"
    values = ["CloudFront-VPCOrigins-Service-SG*"]
  }
  depends_on = [aws_cloudfront_vpc_origin.alb]
}

resource "aws_vpc_security_group_ingress_rule" "alb_from_cloudfront" {
  security_group_id            = aws_security_group.alb.id
  referenced_security_group_id = data.aws_security_group.cloudfront_vpc_origin.id
  ip_protocol                  = "tcp"
  from_port                    = 80
  to_port                      = 80
}

data "aws_cloudfront_cache_policy" "disabled" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_cache_policy" "optimized" {
  name = "Managed-CachingOptimized"
}

data "aws_cloudfront_origin_request_policy" "all_viewer" {
  name = "Managed-AllViewer"
}

resource "aws_cloudfront_distribution" "journeo" {
  enabled         = true
  comment         = "Journeo public entry point"
  price_class     = "PriceClass_All"
  http_version    = "http2and3"
  is_ipv6_enabled = true

  origin {
    origin_id   = "journeo-alb"
    domain_name = aws_lb.journeo.dns_name

    vpc_origin_config {
      vpc_origin_id            = aws_cloudfront_vpc_origin.alb.id
      origin_keepalive_timeout = 5
      origin_read_timeout      = 30
    }
  }

  # Pages and API: never cached, every header, cookie and query string passed on.
  default_cache_behavior {
    target_origin_id         = "journeo-alb"
    viewer_protocol_policy   = "redirect-to-https"
    allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods           = ["GET", "HEAD"]
    cache_policy_id          = data.aws_cloudfront_cache_policy.disabled.id
    origin_request_policy_id = data.aws_cloudfront_origin_request_policy.all_viewer.id
    compress                 = true
  }

  # Next.js build assets have content hashes in their names, so the edge can
  # cache them for a long time and the servers stop serving them.
  ordered_cache_behavior {
    path_pattern           = "/_next/static/*"
    target_origin_id       = "journeo-alb"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    cache_policy_id        = data.aws_cloudfront_cache_policy.optimized.id
    compress               = true
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

output "public_url" {
  value = "https://${aws_cloudfront_distribution.journeo.domain_name}"
}
