# Kiray Video Architecture

## Overview

Property and drone videos require special handling due to file size.
Standard S3 direct delivery is insufficient for large video files.
Kiray uses a professional video pipeline similar to Netflix/YouTube.

---

## Why Videos Are Different

| Content        | Size      | Approach          |
| -------------- | --------- | ----------------- |
| Property photo | 2-5 MB    | S3 direct ✅      |
| Property video | 500MB-2GB | Pipeline required |
| Drone video    | 1-5GB     | Pipeline required |

---

## Video Pipeline Architecture

Seller uploads drone video
↓
S3 Raw Storage
↓
AWS MediaConvert

- Transcodes to multiple qualities
- 1080p (high quality)
- 720p (standard)
- 480p (mobile)
- 360p (slow connection)
- Generates thumbnail automatically
  ↓
  CloudFront CDN + HLS Streaming
- Delivers from closest server
- Adjusts quality to internet speed
- Smooth playback experience
  ↓
  Buyer watches on Kiray
- YouTube-like experience
- Auto quality adjustment

---

## AWS Services Used

| Service                | Purpose             |
| ---------------------- | ------------------- |
| S3                     | Raw video storage   |
| AWS MediaConvert       | Video transcoding   |
| CloudFront             | Global CDN delivery |
| S3 Intelligent Tiering | Cost optimization   |

---

## Cost Analysis

| Cost Item           | Rate                  |
| ------------------- | --------------------- |
| S3 storage          | ~$0.023/GB/month      |
| MediaConvert        | ~$0.015/min of video  |
| CloudFront delivery | ~$0.0085/GB delivered |

### Example: 1 Drone Video (2GB)

Storage: ~$0.05/month
Processing: ~$0.45 one time
Delivery: ~$0.017 per view
10,000 views = $170 delivery cost
Seller pays $500/month for video listing
Profit margin: Good

---

## Monetization

Free listing:

- Photos only
- No video
  Premium listing ($500/month):
- Drone video
- Virtual 3D tour
- Featured in search results
- Analytics dashboard

---

## Schema (Already Ready)

```prisma
model Property {
  videoTour     String?  // CloudFront HLS URL
  virtualTour3D String?  // 3D tour URL
  featuredImage String?  // Auto-generated thumbnail
}
```

---

## Future Considerations

| Feature                 | Description                    | Priority |
| ----------------------- | ------------------------------ | -------- |
| Live property tours     | Real-time video streaming      | Post-MVP |
| Drone video marketplace | Connect sellers with operators | Phase 3  |
| AI property highlights  | Auto-generate video highlights | Phase 3  |
| 360° virtual tours      | Immersive property viewing     | Phase 2  |

---
