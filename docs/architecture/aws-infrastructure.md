My vision of Kiray AWS architecture

Frontend:

- Next.js hosted on CloudFront + S3
- Global CDN for fast property photos
- Edge caching for listing pages

Backend:

- NestJS on ECS Fargate (containerized)
- Auto-scaling based on traffic
- Load balancer (ALB)

Database:

- PostgreSQL on RDS
- Multi-AZ for high availability
- Read replicas for search queries

Cache:

- Redis on ElastiCache
- Property listings cached
- Session management

Storage:

- S3 for property photos
- CloudFront CDN for fast delivery
- Presigned URLs for secure upload

Search:

- OpenSearch for property search
- Better than SQL LIKE queries

Events:

- SQS for async tasks
- Email notifications
- Analytics events

Monitoring:

- CloudWatch logs
- Prometheus + Grafana dashboards
- X-Ray for tracing

May be improve :)
