const AWS = require("aws-sdk");
const https = require("https");

const s3 = new AWS.S3();

// Violation scales managed by the API, thresholds stored here for quick reference
const WARNING_THRESHOLD = 1;
const SUSPENSION_THRESHOLD = 3;
const BAN_THRESHOLD = 5;

const NESTJS_WEBHOOK_URL = process.env.NESTJS_WEBHOOK_URL;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;

// Triggered when Rekognition content moderation flags an image during step function execution
exports.handler = async (event) => {
  console.log("HandleRejection received:", JSON.stringify(event));

  const { bucket, key, photoId, propertyId, userId, moderationScore } = event;

  try {
    // Purge bad file from source bucket instantly to minimize storage liabilities
    await s3
      .deleteObject({
        Bucket: bucket,
        Key: key,
      })
      .promise();

    console.log(`Deleted rejected image: ${key}`);

    const flagReason =
      event.error || "Inappropriate content detected by Rekognition";

    // Offload penalty checking logic to the API where core relational DB logic is maintained
    await callWebhook(
      JSON.stringify({
        photoId,
        status: "REJECTED",
        flagReason,
        moderationScore,
        userId,
        propertyId,
        action: "CHECK_VIOLATIONS",
      }),
    );

    console.log("Rejection webhook called successfully");

    return {
      status: "REJECTION_HANDLED",
      photoId,
      userId,
      flagReason,
      message: "Image deleted and user notified",
    };
  } catch (error) {
    console.error("Handle rejection failed:", error.message);
    // Hard crash if s3 or network calls fail so Step Functions can pick up on retry/DLQ setup
    throw new Error(`RejectionHandlerError: ${error.message}`);
  }
};

function callWebhook(payload) {
  return new Promise((resolve, reject) => {
    const url = new URL(
      "/api/v1/properties/webhook/image-processed",
      NESTJS_WEBHOOK_URL,
    );

    const options = {
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(payload),
        "x-webhook-secret": WEBHOOK_SECRET, // Guard verification key used to trace calls back to this Lambda
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        if (res.statusCode === 200) {
          resolve(data);
        } else {
          // Reject any response outside 200 OK to keep the execution state strictly verified
          reject(new Error(`Webhook failed: ${res.statusCode}`));
        }
      });
    });

    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}
