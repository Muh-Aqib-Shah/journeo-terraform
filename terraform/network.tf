terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

variable "region" {
  type    = string
  default = "ap-southeast-2"
}

provider "aws" {
  region = var.region
  default_tags {
    tags = { Project = "PSA-Journeo" }
  }
}

data "aws_availability_zones" "available" {
  state = "available"
  filter {
    name   = "zone-type"
    values = ["availability-zone"]
  }
}

locals {
  zones = slice(sort(data.aws_availability_zones.available.names), 0, 2)
}

resource "aws_vpc" "journeo" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  tags                 = { Name = "journeo" }
}

resource "aws_internet_gateway" "public" {
  vpc_id = aws_vpc.journeo.id
}

resource "aws_subnet" "web" {
  count                   = 2
  vpc_id                  = aws_vpc.journeo.id
  availability_zone       = local.zones[count.index]
  cidr_block              = cidrsubnet(aws_vpc.journeo.cidr_block, 8, count.index)
  map_public_ip_on_launch = true
  tags                    = { Name = "journeo-web-${count.index + 1}" }
}

resource "aws_subnet" "database" {
  count             = 2
  vpc_id            = aws_vpc.journeo.id
  availability_zone = local.zones[count.index]
  cidr_block        = cidrsubnet(aws_vpc.journeo.cidr_block, 8, count.index + 2)
  tags              = { Name = "journeo-db-${count.index + 1}" }
}

# Private subnets for the internal load balancer. They have no internet route;
# CloudFront reaches the load balancer through a VPC origin instead.
resource "aws_subnet" "lb" {
  count             = 2
  vpc_id            = aws_vpc.journeo.id
  availability_zone = local.zones[count.index]
  cidr_block        = cidrsubnet(aws_vpc.journeo.cidr_block, 8, count.index + 4)
  tags              = { Name = "journeo-lb-${count.index + 1}" }
}

resource "aws_route_table" "web" {
  vpc_id = aws_vpc.journeo.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.public.id
  }
}

resource "aws_route_table_association" "web" {
  count          = 2
  subnet_id      = aws_subnet.web[count.index].id
  route_table_id = aws_route_table.web.id
}
