variable "name" { type = string }

resource "aws_elasticache_cluster" "app" {
  cluster_id           = var.name
  engine               = "redis"
  node_type            = "cache.t4g.micro"
  num_cache_nodes      = 1
  parameter_group_name = "default.redis7"
  # L8: encryption at rest. In-transit encryption is NOT enabled here: for
  # Redis it requires an AUTH token (auth_token), which is an owner
  # decision + secret, not a one-line flag — see the fix log.
  at_rest_encryption_enabled = true
}
