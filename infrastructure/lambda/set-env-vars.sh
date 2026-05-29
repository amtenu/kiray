#!/bin/bash

# sets environment variables for all Lambda functions
# lambda needs these to call NestJS webhook
#         and send email notifications

REGION="ca-central-1"

# read from environment or set directly

WEBHOOK_SECRET="${WEBHOOK_SECRET}"
NESTJS_WEBHOOK_URL="${NESTJS_WEBHOOK_URL}"
FROM_EMAIL="noreply@kiray.ca"
APP_URL="http://localhost:3000"

FUNCTIONS=(
  "kiray-validate-image"
  "kiray-scan-content"
  "kiray-generate-thumbnail"
  "kiray-generate-medium"
  "kiray-update-database"
  "kiray-notify-user"
  "kiray-handle-rejection"
  "kiray-handle-failure"
)

echo "Setting environment variables for all Lambda functions..."

for FUNC in "${FUNCTIONS[@]}"; do
  echo "Updating ${FUNC}..."
  
  aws lambda update-function-configuration \
    --function-name ${FUNC} \
    --environment Variables="{NESTJS_WEBHOOK_URL=${NESTJS_WEBHOOK_URL},WEBHOOK_SECRET=${WEBHOOK_SECRET},FROM_EMAIL=${FROM_EMAIL},APP_URL=${APP_URL}}" \
    --region ${REGION} \
    --no-cli-pager \
    --output text \
    --query 'FunctionName'

  echo " ${FUNC} updated!"
done

echo "All functions updated!"