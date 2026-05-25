// scans image for inappropriate content

const AWS = require("aws-sdk");
const rekognition = new AWS.Rekognition();

// content categories to block
// whitelist of inappropriate content types from AWS Rekognition moderation taxonomy
const BLOCKED_CATEGORIES = [
  "Explicit Nudity",
  "Violence",
  "Visually Disturbing",
  "Hate Symbols",
  "Drugs & Tobacco",
  "Gambling",
  "Rude Gestures",
];

// confidence threshold 80% confidence before blocking

const CONFIDENCE_THRESHOLD = 80;

exports.handler = async (event) => {
  console.log("ScanContent received:", JSON.stringify(event));

  const { bucket, key, photoId, propertyId, userId } = event;

  try {
    const result = await rekognition
      .detectModerationLabels({
        Image: {
          S3Object: {
            Bucket: bucket,
            Name: key,
          },
        },
        MinConfidence: CONFIDENCE_THRESHOLD,
      })
      .promise();

    console.log("Rekognition result:", JSON.stringify(result));

    // check for blocked content
    const flaggedLabels = result.ModerationLabels.filter((label) =>
      BLOCKED_CATEGORIES.some(
        (category) => label.ParentName === category || label.Name === category,
      ),
    );

    // reject if inappropriate content found
    if (flaggedLabels.length > 0) {
      const topLabel = flaggedLabels[0];
      console.error("Inappropriate content detected:", topLabel);

      // custom error for Step Functions to catch
      // step Functions routes InappropriateContentError to HandleRejection state specifically
      const error = new Error(
        `Inappropriate content detected: ${topLabel.Name} (${topLabel.Confidence}% confidence)`,
      );
      error.name = "InappropriateContentError";
      throw error;
    }

    // Pass clean image to next step

    const highestScore =
      result.ModerationLabels.length > 0
        ? Math.max(...result.ModerationLabels.map((l) => l.Confidence))
        : 0;

    return {
      status: "CONTENT_APPROVED",
      bucket,
      key,
      photoId,
      propertyId,
      userId,
      moderationScore: highestScore,
    };
  } catch (error) {
    // re-throw InappropriateContentError as-is because  Step Functions needs exact error name to route correctly
    if (error.name === "InappropriateContentError") {
      throw error;
    }
    console.error("Content scan failed:", error.message);
    throw new Error(`ContentScanError: ${error.message}`);
  }
};
