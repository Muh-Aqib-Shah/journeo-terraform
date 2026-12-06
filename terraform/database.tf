resource "aws_security_group" "database" {
  name_prefix = "journeo-db-"
  vpc_id      = aws_vpc.journeo.id
}

resource "aws_vpc_security_group_ingress_rule" "mysql_from_app" {
  security_group_id            = aws_security_group.database.id
  referenced_security_group_id = aws_security_group.app.id
  ip_protocol                  = "tcp"
  from_port                    = 3306
  to_port                      = 3306
}

resource "aws_vpc_security_group_egress_rule" "app_to_mysql" {
  security_group_id            = aws_security_group.app.id
  referenced_security_group_id = aws_security_group.database.id
  ip_protocol                  = "tcp"
  from_port                    = 3306
  to_port                      = 3306
}

resource "aws_db_subnet_group" "journeo" {
  name_prefix = "journeo-"
  subnet_ids  = aws_subnet.database[*].id
}

resource "aws_db_parameter_group" "journeo" {
  name_prefix = "journeo-"
  family      = "mysql8.4"
  parameter {
    name  = "log_bin_trust_function_creators"
    value = "1"
  }
}

resource "aws_db_instance" "journeo" {
  identifier_prefix           = "journeo-"
  engine                      = "mysql"
  engine_version              = "8.4"
  instance_class              = "db.t4g.micro"
  allocated_storage           = 20
  storage_type                = "gp3"
  storage_encrypted           = true
  db_name                     = "journeo"
  username                    = "journeo_admin"
  manage_master_user_password = true
  multi_az                    = false
  publicly_accessible         = false
  db_subnet_group_name        = aws_db_subnet_group.journeo.name
  parameter_group_name        = aws_db_parameter_group.journeo.name
  vpc_security_group_ids      = [aws_security_group.database.id]
  skip_final_snapshot         = true
}
