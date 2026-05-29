const AWS = require("aws-sdk");
const https = require("https");

const s3 = new AWS.S3();
const NESTJS_WEBHOOK_URL = process.env.NESTJS_WEBHOOK_URL;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;

// Catch-all block for the Step Functions execution loop to handle runtime crashes or infrastructure bugs
exports.handler = async (event) => {
  console.log("HandleFailure received:", JSON.stringify(event));

  const { bucket, key, photoId, propertyId, userId } = event;

  // Step Functions passes the execution exception context down via the error/Cause fields
  const errorMessage = event.error || event.Cause || "Unknown technical error";

  console.error("Pipeline failure:", errorMessage);

  try {
    // Attempting to clear out orphaned partial files from s3 to avoid leaking storage space
    if (bucket && key) {
      try {
        // Cleaning up the source image since processing failed and we won't generate derivatives
        await s3
          .deleteObject({
            Bucket: bucket,
            Key: key,
          })
          .promise();
        console.log("Cleaned up S3 file:", key);
      } catch (s3Error) {
        // Silencing s3 errors since the file might not have even dropped before the execution failed
        console.warn("S3 cleanup failed:", s3Error.message);
      }
    }

    // Ping the backend API with a FAILED state so the UI updates and gives the user a retry option
    await callWebhook(
      JSON.stringify({
        photoId,
        status: "FAILED",
        flagReason: `Technical error: ${errorMessage}`,
        userId,
        propertyId,
      }),
    );

    console.log("Failure webhook called successfully");

    // Return payload structured for Step Functions history log clarity
    return {
      status: "FAILURE_HANDLED",
      photoId,
      userId,
      errorMessage,
      message: "User notified to retry upload",
    };
  } catch (error) {
    // Return gracefully instead of crashing here so the overall state machine run can close clean
    console.error("HandleFailure itself failed:", error.message);

    return {
      status: "CRITICAL_FAILURE",
      photoId,
      errorMessage: error.message,
    };
  }
};

// Standard native https wrapper to keep deployment packages small without axios node_modules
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
        "x-webhook-secret": WEBHOOK_SECRET, // Using the standard app key validation pattern to prevent request spoofing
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
