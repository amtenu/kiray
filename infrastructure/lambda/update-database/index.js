const https = require("https");

const NESTJS_WEBHOOK_URL = process.env.NESTJS_WEBHOOK_URL;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;

// Notifies main NestJS API to update photo status in DB instead of direct Lambda-to-DB connection
exports.handler = async (event) => {
  console.log("UpdateDatabase received:", JSON.stringify(event));

  // Expects array output from Step Functions Parallel state: [thumbnailResult, mediumResult]
  const [thumbnailResult, mediumResult] = event;

  const { photoId, propertyId, userId, moderationScore } = thumbnailResult;

  const { thumbnailKey } = thumbnailResult;
  const { mediumKey } = mediumResult;

  try {
    const payload = JSON.stringify({
      photoId,
      status: "APPROVED",
      thumbnailKey,
      mediumKey,
      moderationScore,
    });

    await callWebhook(payload);

    return {
      status: "DATABASE_UPDATED",
      photoId,
      propertyId,
      userId,
      thumbnailKey,
      mediumKey,
    };
  } catch (error) {
    console.error("Database update failed:", error.message);
    throw new Error(`DatabaseUpdateError: ${error.message}`);
  }
};

// Using native https module to avoid bundling external dependencies like axios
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
        "x-webhook-secret": WEBHOOK_SECRET, // Validated by NestJS guard for request verification
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        // Only resolve on 200 OK, otherwise fail so Step Functions can handle retry logic
        if (res.statusCode === 200) {
          resolve(data);
        } else {
          reject(new Error(`Webhook failed: ${res.statusCode} ${data}`));
        }
      });
    });

    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}
