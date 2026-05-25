// Validates uploaded image before processing
//rekognition costs money - don't scan garbage files

const AWS = require("aws-sdk");
const s3 = new AWS.S3();

//  Whitelist approach - reject everything not explicitly allowed
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

//10MB limit prevents abuse and slow processing
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

exports.handler = async (event) => {
  console.log("ValidateImage received:", JSON.stringify(event));

  const { bucket, key, photoId, propertyId, userId } = event;

  try {
    // headObject gets metadata WITHOUT downloading file for faster and cheap and no download

    const metadata = await s3
      .headObject({
        Bucket: bucket,
        Key: key,
      })
      .promise();

    console.log("File metadata:", JSON.stringify(metadata));

    const fileSize = metadata.ContentLength;
    if (fileSize > MAX_FILE_SIZE) {
      throw new Error(
        `File too large: ${fileSize} bytes. Maximum is ${MAX_FILE_SIZE} bytes`,
      );
    }

    const contentType = metadata.ContentType;
    if (!ALLOWED_MIME_TYPES.includes(contentType)) {
      throw new Error(
        `Invalid file type: ${contentType}. Allowed: ${ALLOWED_MIME_TYPES.join(", ")}`,
      );
    }

    // verify file can be read (corrupt check)
    // by getting first 1KB of file

    await s3
      .getObject({
        Bucket: bucket,
        Key: key,
        Range: "bytes=0-1023", // first 1KB only
      })
      .promise();

    // return success with clean metadata
    // next Lambda (ScanContent) needs this info
    return {
      status: "VALIDATED",
      bucket,
      key,
      photoId,
      propertyId,
      userId,
      metadata: {
        fileSize,
        contentType,
        lastModified: metadata.LastModified,
      },
    };
  } catch (error) {
    console.error("Validation failed:", error.message);

    // throw error to trigger Step Functions Catch
    //  Step Functions catches this and routes to HandleFailure state
    throw new Error(`ImageValidationError: ${error.message}`);
  }
};
