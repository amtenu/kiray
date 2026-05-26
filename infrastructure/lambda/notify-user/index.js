const AWS = require("aws-sdk");
// Using older v2 SDK format to match existing project lambda configurations
const ses = new AWS.SES({ region: process.env.AWS_REGION });

const FROM_EMAIL = process.env.FROM_EMAIL || "noreply@kiray.ca";
const APP_URL = process.env.APP_URL || "http://localhost:3000";

exports.handler = async (event) => {
  console.log("NotifyUser received:", JSON.stringify(event));

  const { photoId, propertyId, userId, thumbnailKey, mediumKey } = event;

  try {
    // dynamic routing back to the specific listing detail page
    const propertyUrl = `${APP_URL}/properties/${propertyId}`;

    await ses
      .sendEmail({
        Source: FROM_EMAIL,
        Destination: {
          // TODO: Ensure step functions state machine passes userEmail in the input payload
          ToAddresses: [event.userEmail || "user@example.com"],
        },
        Message: {
          Subject: {
            Data: "✅ Your property photo is ready on Kiray!",
            Charset: "UTF-8",
          },
          Body: {
            Html: {
              Data: `
              <html>
                <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <h2 style="color: #2563eb;">Your photo is ready! 🏠</h2>
                  <p>Great news! Your property photo has been processed and approved.</p>
                  <p>It is now live on your listing.</p>
                  <a href="${propertyUrl}" 
                     style="background: #2563eb; color: white; padding: 12px 24px; 
                            text-decoration: none; border-radius: 6px; display: inline-block;">
                    View Your Listing
                  </a>
                  <hr style="margin: 24px 0; border: none; border-top: 1px solid #e5e7eb;">
                  <p style="color: #6b7280; font-size: 12px;">
                    Kiray — Calgary's Smart Real Estate Marketplace
                  </p>
                </body>
              </html>
            `,
              Charset: "UTF-8",
            },
            Text: {
              Data: `Your property photo is ready! View your listing: ${propertyUrl}`,
              Charset: "UTF-8",
            },
          },
        },
      })
      .promise();

    console.log("Email notification sent successfully");

    return {
      status: "USER_NOTIFIED",
      photoId,
      propertyId,
      message: "Email notification sent",
    };
  } catch (error) {
    console.error("Notification failed:", error.message);

    // catching error so notification failures don't tank the whole workflow—the assets are already processed.
    return {
      status: "NOTIFICATION_FAILED",
      photoId,
      propertyId,
      error: error.message,
    };
  }
};
