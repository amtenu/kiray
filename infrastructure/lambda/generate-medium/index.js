// generates medium size from approved image
// property detail page needs larger image
// 800x600 shows room details clearly

const AWS = require("aws-sdk");
const Sharp = require("sharp");

const s3 = new AWS.S3();

// medium size dimensions

const MEDIUM_WIDTH = 800;
const MEDIUM_HEIGHT = 600;

// slightly higher quality than thumbnail

const WEBP_QUALITY = 85;

exports.handler = async (event) => {
  console.log("GenerateMedium received:", JSON.stringify(event));

  const { bucket, key, photoId, propertyId, userId, moderationScore } = event;

  try {
    // download original from S3
    const originalImage = await s3
      .getObject({
        Bucket: bucket,
        Key: key,
      })
      .promise();

    // resize and convert to WebP
    //no cropping - user sees everything
    //different from thumbnail (fit:cover)
    const medium = await Sharp(originalImage.Body)
      .resize(MEDIUM_WIDTH, MEDIUM_HEIGHT, {
        fit: "inside", // preserves aspect ratio
        withoutEnlargement: true, // don't upscale small images
      })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();

    // build S3 key for medium
    // originals/abc-123.jpg → medium/abc-123.webp
    const mediumKey = key
      .replace("originals/", "medium/")
      .replace(/\.[^.]+$/, ".webp");

    //upload to S3
    await s3
      .putObject({
        Bucket: bucket,
        Key: mediumKey,
        Body: medium,
        ContentType: "image/webp",
        CacheControl: "max-age=31536000",
      })
      .promise();

    //rgieturn mediumKey
    return {
      status: "MEDIUM_GENERATED",
      mediumKey,
      photoId,
      propertyId,
      userId,
      moderationScore,
    };
  } catch (error) {
    console.error("Medium generation failed:", error.message);
    throw new Error(`MediumGenerationError: ${error.message}`);
  }
};
