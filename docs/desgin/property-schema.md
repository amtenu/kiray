# Property Schema Design

## Overview

This document outlines the database schema design for properties in Kiray. The schema supports both **sell** and **rent** listings, with proper handling of different property types (House, Condo, Townhouse, Land).

## Design Decisions

### 1. Single Table vs Multiple Tables

**Decision:** Single table (`Property`) with conditional fields.

**Rationale:**

- Simpler to query and maintain
- Most fields are shared across property types
- Makes search and filtering easier
- Easier to implement for MVP

### 2. Price Handling

**Challenge:** Sell prices (one-time) vs Rent prices (monthly) need different handling.

**Solution:**

- `price`: Store the numeric amount
- `priceType`: Enum to indicate if it's one-time (Sell) or recurring (Rent)

### 3. Property Type Variations

| Property Type | Bedrooms | Bathrooms | Square Feet | Lot Size |
| ------------- | -------- | --------- | ----------- | -------- |
| House         | ✅       | ✅        | ✅          | Optional |
| Condo         | ✅       | ✅        | ✅          | ❌       |
| Townhouse     | ✅       | ✅        | ✅          | Optional |
| Land          | ❌       | ❌        | ❌          | ✅       |

**Solution:** Use optional fields (`?`) for property-specific attributes.

### 4. Map Integration

To support map views and location-based search:

- `latitude` and `longitude`: For map pin placement
- `address`: User-friendly display
- `neighborhood`, `city`, `province`: For search filters

### 5. Action-Specific Fields

| Field                 | Sell | Rent |
| --------------------- | ---- | ---- |
| `isSold` / `soldDate` | ✅   | ❌   |
| `securityDeposit`     | ❌   | ✅   |
| `availableDate`       | ❌   | ✅   |
| `leaseTerm`           | ❌   | ✅   |
| `utilitiesIncluded`   | ❌   | ✅   |

---

## Database Schema (Prisma)

```prisma
model Property {
  id          String   @id @default(cuid())

  // Basic Info
  title       String
  description String
  price       Float
  priceType   PriceType

  // Address & Location (for maps)
  address     String
  neighborhood String?
  city        String
  province    String
  postalCode  String?
  latitude    Float?
  longitude   Float?

  // Property Details
  propertyType PropertyType
  action      ActionType

  // Rooms
  bedrooms    Int?
  bathrooms   Int?

  // Size
  squareFeet  Int?
  lotSize     String?

  // Sell-specific
  isSold      Boolean?   @default(false)
  soldDate    DateTime?

  // Rent-specific
  securityDeposit Float?
  availableDate  DateTime?
  leaseTerm      String?
  utilitiesIncluded Boolean? @default(false)

  // Media
  photos      Json
  featuredImage String?   // Primary photo for listing cards
  videoTour     String?   // YouTube/Vimeo URL
  floorPlan     String?   // Floor plan image URL
  virtualTour3D String?   // 3D Matterport tour
  streetView    String?   // Google Street View embed URL

  // Metadata
  views       Int        @default(0)
  postedBy    User       @relation(fields: [postedById], references: [id])
  postedById  String

  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
}

enum PropertyType {
  House
  Condo
  Townhouse
  Land
}

enum ActionType {
  Sell
  Rent
}

enum PriceType {
  ONE_TIME
  RECURRING
}
```

## API Endpoints (Planned)

| Method | Endpoint          | Description         | Auth          |
| ------ | ----------------- | ------------------- | ------------- |
| POST   | `/properties`     | Create listing      | ✅ Required   |
| GET    | `/properties`     | List all properties | ❌ Public     |
| GET    | `/properties/:id` | Get single property | ❌ Public     |
| PUT    | `/properties/:id` | Update listing      | ✅ Owner only |
| DELETE | `/properties/:id` | Delete listing      | ✅ Owner only |

---

## Version History

| Date       | Author             | Changes                 |
| ---------- | ------------------ | ----------------------- |
| 2026-03-31 | @ Kiray(Developer) | Initial design document |
