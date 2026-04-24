Free:

- 1 alert setup
- Daily digest email
- Max 5 matches per day

Basic ($9.99/month):

- 3 alert setups
- Instant email notification
- Unlimited matches

Premium ($19.99/month):

- Unlimited alerts
- Instant email + SMS
- Push notifications
- First to see new listings
- "Early access" badge

New property published
↓
PropertyService triggers event
↓
Alert matching service runs

- Finds all matching subscriptions
  ↓
  Notification service sends:
- Email via AWS SES
- SMS via AWS SNS
- Push via Firebase
  ↓
  Buyer receives alert instantly

- AWS SES - email delivery
- AWS SNS - SMS notifications
- AWS SQS - async job queue
- Redis - real-time pub/sub
- Firebase - push notifications

Property alerts connects to:

- Monetization (subscriptions)
- Redis (real-time pub/sub)
- AWS infrastructure
- Email/SMS marketing
- User retention
- Data analytics
