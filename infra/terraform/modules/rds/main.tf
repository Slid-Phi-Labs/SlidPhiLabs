variable "name" { type = string }

resource "aws_db_instance" "app" {
  identifier        = var.name
  engine            = "postgres"
  engine_version    = "16"
  instance_class    = "db.t4g.micro"
  allocated_storage = 20
variable "name" { type = string }

# L8: the database password is a sensitive variable with NO default and NO
# literal value in-repo. Supply it at apply time only (TF_VAR_db_password
# or an untracked .tfvars file) — never commit a value.
variable "db_password" {
  type      = string
  sensitive = true
}

resource "aws_db_instance" "app" {
  identifier        = var.name
  engine            = "postgres"
  engine_version    = "16"
  instance_class    = "db.t4g.micro"
  allocated_storage = 20
  username          = "lab"
  password          = var.db_password
  # L8: encryption at rest (AWS-managed KMS key by default).
  storage_encrypted   = true
  skip_final_snapshot = true
}
}
