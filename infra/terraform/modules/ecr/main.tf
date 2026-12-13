variable "name" { type = string }

resource "aws_ecr_repository" "app" {
  name = var.name
  image_scanning_configuration { scan_on_push = true }
  # L8: encryption at rest (AES-256, AWS-managed key).
  encryption_configuration { encryption_type = "AES256" }
}
