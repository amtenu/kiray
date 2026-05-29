#!/bin/bash

# Configuration settings for ca-central-1 deployment targets
REGION="ca-central-1"
ACCOUNT_ID="516733997966"
ROLE_ARN="arn:aws:iam::${ACCOUNT_ID}:role/kiray-lambda-role"
LAYER_ARN="arn:aws:lambda:${REGION}:${ACCOUNT_ID}:layer:kiray-sharp-layer:1"
RUNTIME="nodejs18.x"

# Registration list of all operational lambdas in the image processing workflow
FUNCTIONS=(
  "validate-image"
  "scan-content"
  "generate-thumbnail"
  "generate-medium"
  "update-database"
  "notify-user"
  "handle-rejection"
  "handle-failure"
)

# Image processing functions require the pre-built Sharp layer for resizing bin operations
SHARP_FUNCTIONS=(
  "generate-thumbnail"
  "generate-medium"
)

echo "Deploying Kiray Lambda functions..."

for FUNC in "${FUNCTIONS[@]}"; do
  echo "Packaging ${FUNC}..."
  
  # Step into individual directories to cleanly isolate files inside the zip root
  cd ${FUNC}
  zip -r ${FUNC}.zip index.js
  
  NEEDS_SHARP=false
  for SHARP_FUNC in "${SHARP_FUNCTIONS[@]}"; do
    if [ "$FUNC" == "$SHARP_FUNC" ]; then
      NEEDS_SHARP=true
      break
    fi
  done

  # Query AWS to see if we're creating from scratch or just pushing a code change
  FUNC_EXISTS=$(aws lambda get-function \
    --function-name kiray-${FUNC} \
    --region ${REGION} 2>&1)

  if echo "$FUNC_EXISTS" | grep -q "Function not found"; then
    echo "Creating ${FUNC}..."
    
    if [ "$NEEDS_SHARP" = true ]; then
      # Allocating more memory (512MB) for intensive image resizing operations
      aws lambda create-function \
        --function-name kiray-${FUNC} \
        --runtime ${RUNTIME} \
        --role ${ROLE_ARN} \
        --handler index.handler \
        --zip-file fileb://${FUNC}.zip \
        --layers ${LAYER_ARN} \
        --timeout 30 \
        --memory-size 512 \
        --region ${REGION} \
        --no-cli-pager 
    else
      # Non-image tasks stay on standard 256MB micro-instances to manage cloud spend
      aws lambda create-function \
        --function-name kiray-${FUNC} \
        --runtime ${RUNTIME} \
        --role ${ROLE_ARN} \
        --handler index.handler \
        --zip-file fileb://${FUNC}.zip \
        --timeout 30 \
        --memory-size 256 \
        --region ${REGION} \
        --no-cli-pager 
    fi
  else
    # Quick hot-swap of codebase directly bypassing config modifications for faster speeds
    echo "Updating ${FUNC}..."
    aws lambda update-function-code \
      --function-name kiray-${FUNC} \
      --zip-file fileb://${FUNC}.zip \
      --region ${REGION}
  fi

  # Apply unified environment variables across all functions in the pipeline
  aws lambda update-function-configuration \
    --function-name kiray-${FUNC} \
    --environment Variables="{
      NESTJS_WEBHOOK_URL=${NESTJS_WEBHOOK_URL},
      WEBHOOK_SECRET=${WEBHOOK_SECRET},
      FROM_EMAIL=noreply@kiray.ca,
      APP_URL=http://localhost:3000
    }" \
    --region ${REGION} \
    --no-cli-pager 

  # Delete local zip file post-upload to keep the workspace git history clean
  rm ${FUNC}.zip
  cd ..
  
  echo "${FUNC} deployed!"
done

echo "All Lambda functions deployed!"