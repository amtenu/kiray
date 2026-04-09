# Kiray Database Design

## Overview

Kiray uses PostgreSQL as its primary relational database.
Managed via Prisma ORM with a full migration history.
Running locally via Docker on port 5433.

---

## Technology Choices

| Tool       | Purpose           | Why                                         |
| ---------- | ----------------- | ------------------------------------------- |
| PostgreSQL | Primary database  | Robust, reliable, supports arrays and JSON  |
| Prisma ORM | Database client   | Type-safe queries, auto migration, great DX |
| Docker     | Local development | Consistent environment across machines      |
| Redis      | Caching layer     | Session management, rate limiting           |

---

## Database Credentials (Local Development)

Never commit real credentials. These are local only.

| Field    | Value     |
| -------- | --------- |
| Host     | localhost |
| Port     | 5433      |
| Database | kiray_dev |
| Schema   | public    |

Production credentials live in AWS Secrets Manager (planned).

---

## Migration Strategy

We use Prisma Migrate for all schema changes.

### Rules

- Never modify the database directly
- Every schema change goes through a migration
- Migrations are committed to git
- Migration names describe what changed

### Running Migrations

```bash
# Create and apply new migration
npx prisma migrate dev --name describe-your-change

# Reset database (development only)
npx prisma migrate reset

# Apply migrations in production
npx prisma migrate deploy
```

---

## Data Models

### User

Represents a registered user of Kiray.

| Field     | Type          | Description             |
| --------- | ------------- | ----------------------- |
| id        | String (cuid) | Unique identifier       |
| email     | String        | Unique email address    |
| password  | String        | Bcrypt hashed password  |
| name      | String?       | Display name            |
| role      | UserRole      | BUYER, SELLER, or ADMIN |
| createdAt | DateTime      | Account creation date   |
| updatedAt | DateTime      | Last update timestamp   |

#### User Roles

| Role   | Description                                  |
| ------ | -------------------------------------------- |
| BUYER  | Default role. Can browse and contact sellers |
| SELLER | Automatically assigned on first listing      |
| ADMIN  | Full platform access and moderation          |

---

### Property

Represents a real estate listing on Kiray.

| Field             | Type           | Description                        |
| ----------------- | -------------- | ---------------------------------- |
| id                | String (cuid)  | Unique identifier                  |
| slug              | String         | SEO-friendly unique URL identifier |
| title             | String         | Listing title                      |
| description       | String         | Full property description          |
| price             | Float          | Listing price                      |
| priceType         | PriceType      | ONE_TIME or RECURRING              |
| status            | PropertyStatus | DRAFT, PUBLISHED, ARCHIVED         |
| address           | String         | Street address                     |
| neighborhood      | String?        | Calgary neighborhood               |
| city              | String         | City (Calgary)                     |
| province          | String         | Province (AB)                      |
| postalCode        | String?        | Postal code                        |
| latitude          | Float?         | GPS latitude for mapping           |
| longitude         | Float?         | GPS longitude for mapping          |
| propertyType      | PropertyType   | HOUSE, CONDO, TOWNHOUSE, LAND      |
| action            | ActionType     | SELL or RENT                       |
| bedrooms          | Int?           | Number of bedrooms                 |
| bathrooms         | Int?           | Number of bathrooms                |
| squareFeet        | Int?           | Interior size in square feet       |
| landSize          | Float?         | Lot size in square feet            |
| garage            | Boolean?       | Has garage                         |
| basement          | Boolean?       | Has basement                       |
| isSold            | Boolean?       | Sell listings only                 |
| soldDate          | DateTime?      | Date sold                          |
| securityDeposit   | Float?         | Rent listings only                 |
| availableDate     | DateTime?      | Rental availability date           |
| leaseTerm         | String?        | Rental lease term                  |
| utilitiesIncluded | Boolean?       | Utilities included in rent         |
| photos            | String[]       | Array of photo URLs (S3)           |
| featuredImage     | String?        | Primary listing image URL          |
| videoTour         | String?        | Video tour URL                     |
| floorPlan         | String?        | Floor plan image URL               |
| virtualTour3D     | String?        | 3D virtual tour URL                |
| streetView        | String?        | Street view URL                    |
| isDeleted         | Boolean        | Soft delete flag                   |
| deletedAt         | DateTime?      | Soft delete timestamp              |
| views             | Int            | View count                         |
| postedById        | String         | Reference to User                  |
| createdAt         | DateTime       | Listing creation date              |
| updatedAt         | DateTime       | Last update timestamp              |

---

## Enums

| Enum           | Values                        | Description        |
| -------------- | ----------------------------- | ------------------ |
| PropertyType   | HOUSE, CONDO, TOWNHOUSE, LAND | Type of property   |
| ActionType     | SELL, RENT                    | Listing purpose    |
| PriceType      | ONE_TIME, RECURRING           | Payment structure  |
| PropertyStatus | DRAFT, PUBLISHED, ARCHIVED    | Listing visibility |
| UserRole       | BUYER, SELLER, ADMIN          | User permissions   |

---

## Key Design Decisions

### Why Soft Deletes?

Properties are never hard deleted. Instead isDeleted
is set to true and deletedAt is recorded.

Reasons:

- Data recovery if user deletes by accident
- Audit trail for compliance
- Analytics on deleted listings
- Future: export to S3 data lake for analysis

### Why String[] for photos?

Originally Json type. Changed to String[] because:

- Type safe — Prisma knows exactly what's inside
- Queryable — can filter by photo count
- Consistent — always an array of URLs

### Why slug field?

- SEO friendly URLs
- /properties/modern-condo-beltline-abc123
- Better than /properties/cjld2cjxh0000qzrmn831i7rn
- Generated from address + price + nanoid

### Why cuid() over uuid()?

- Shorter than uuid
- URL friendly
- Sortable by creation time
- Better performance as primary key

---

## Relationships

User (1) ────────── (many) Property

One user can have many property listings.
A property belongs to exactly one user.

---

## Future Considerations

| Feature            | Description                       | Priority |
| ------------------ | --------------------------------- | -------- |
| Database indexes   | Add indexes for common queries    | Post-MVP |
| Geospatial queries | PostGIS for location search       | Phase 2  |
| Analytics pipeline | DynamoDB + S3 + Athena            | Phase 2  |
| Full text search   | Property title/description search | Phase 2  |

---

## Migration History

| Migration | Description                      | Date       |
| --------- | -------------------------------- | ---------- |
| 001       | Initial schema (User + Property) | 2026-04-08 |
| 002       | extend-property-and-user-models  | 2026-04-08 |
