// generates thumbnail from approved image
// listing cards need small fast-loading image  200x200 WebP = fast load + consistent UI

const AWS = require("aws-sdk");
const Sharp = require("sharp");

const s3 = new AWS.S3();

const THUMBNAIL_WIDTH = 200;
const THUMBNAIL_HEIGHT = 200;
const WEBP_QUALITY = 80;

exports.handler = async (event) => {
  console.log("GenerateThumbnail received:", JSON.stringify(event));

  // event comes from Step Functions Parallel branch
  //parallel state passes same input to both branches
  const { bucket, key, photoId, propertyId, userId, moderationScore } = event;

  try {
    //download original from S3
    const originalImage = await s3
      .getObject({
        Bucket: bucket,
        Key: key,
      })
      .promise();

    // resize and convert to WebP
    const thumbnail = await Sharp(originalImage.Body)
      .resize(THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT, {
        fit: "cover",
        position: "centre",
      })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();

    // build S3 key for thumbnail
    // originals/abc-123.jpg → thumbnails/abc-123.webp
    const thumbnailKey = key
      .replace("originals/", "thumbnails/")
      .replace(/\.[^.]+$/, ".webp");

    // upload thumbnail to S3
    await s3
      .putObject({
        Bucket: bucket,
        Key: thumbnailKey,
        Body: thumbnail,
        ContentType: "image/webp",
        // cache for 1 year in browser --reduce CloudFront calls
        CacheControl: "max-age=31536000",
      })
      .promise();

    //return thumbnail key
    // step Functions collects both parallel results
    // updateDatabase needs both thumbnailKey and mediumKey
    return {
      status: "THUMBNAIL_GENERATED",
      thumbnailKey,
      photoId,
      propertyId,
      userId,
      moderationScore,
    };
  } catch (error) {
    console.error("Thumbnail generation failed:", error.message);
    throw new Error(`ThumbnailGenerationError: ${error.message}`);
  }
};
