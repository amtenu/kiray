# Kiray Search Architecture

## Overview

Kiray's search is designed to evolve with the platform.
MVP uses PostgreSQL full text search. Architecture supports
swapping in AWS OpenSearch when traffic justifies the cost.

---

## Search Components

### 1. Filtering

Hard constraints applied before ranking.

| Filter       | Type        | Example                   |
| ------------ | ----------- | ------------------------- |
| city         | Exact match | city = 'Calgary'          |
| propertyType | Enum match  | type = 'CONDO'            |
| action       | Enum match  | action = 'SELL'           |
| minPrice     | Range       | price >= 300000           |
| maxPrice     | Range       | price <= 600000           |
| minBedrooms  | Range       | bedrooms >= 2             |
| minBathrooms | Range       | bathrooms >= 1            |
| neighborhood | Exact match | neighborhood = 'Beltline' |

### 2. Full Text Search

Powered by PostgreSQL tsvector and tsquery.

```sql
SELECT *,
ts_rank(
  to_tsvector('english', title || ' ' || description),
  to_tsquery('english', 'condo')
) as rank
FROM properties
WHERE
  to_tsvector('english', title || description)
  @@ to_tsquery('english', 'condo')
ORDER BY rank DESC
```

### 3. Stemming

PostgreSQL English dictionary reduces words to root form.

| User Searches | Also Finds           |
| ------------- | -------------------- |
| renting       | rent, rental, rented |
| condos        | condo, condominium   |
| buying        | buy, buyer, bought   |
| bedroom       | bedrooms, bed        |

### 4. Ranking Formula

Final Score =
Text Relevance (40%) → ts_rank() score
Agent Rating (30%) → verified agents ranked higher
Property Views (20%) → popular listings ranked higher
Recency (10%) → newer listings ranked higher

---

## How Agent Rating Affects Search

### Factor 1 — Boosted Ranking

Agent with 4.8 rating → listings appear higher
Agent with 2.1 rating → listings ranked lower
Even if text relevance is lower, trust score boosts position

### Factor 2 — Filter Option

Buyer filters:
→ "Show only verified agents"
→ "Minimum 4 star rating"
→ Removes low quality listings from results

### Factor 3 — Quality Signal

Low rated agent:
→ More complaints = lower visibility
→ Protects buyers from bad actors
→ Incentivizes quality listings

---

## Caching Strategy

Search results cached in Redis
TTL: 2 minutes (shorter than property cache)
Cache key:
search:{city}:{type}:{minPrice}:{maxPrice}:{page}:{limit}
Cache invalidation:
→ Any property created/updated/deleted
→ Clear ALL search caches
→ Next search gets fresh data from PostgreSQL
Why shorter TTL?
→ Search has infinite filter combinations
→ Precise invalidation is impractical
→ 2 minutes balances performance vs freshness

---

## API Design

GET /api/v1/properties/search
Query Parameters:
→ q (string) free text search
→ city (string) Calgary neighborhood
→ type (enum) HOUSE|CONDO|TOWNHOUSE|LAND
→ action (enum) SELL|RENT
→ minPrice (number) minimum price CAD
→ maxPrice (number) maximum price CAD
→ minBedrooms (number) minimum bedrooms
→ minBathrooms(number) minimum bathrooms
→ sortBy (enum) relevance|price_asc|price_desc|newest|most_viewed
→ page (number) default 1
→ limit (number) default 10
Response:
{
"success": true,
"data": [...properties],
"meta": {
"total": 100,
"page": 1,
"limit": 10,
"totalPages": 10,
"query": "condo calgary"
}
}

---

## Search Evolution Roadmap

| Phase | Engine                            | When                           |
| ----- | --------------------------------- | ------------------------------ |
| MVP   | PostgreSQL full text + filters    | Now                            |
| V2    | PostgreSQL + agent rating formula | After ratings feature          |
| V3    | AWS OpenSearch                    | When traffic justifies cost    |
| V4    | ML ranking model                  | When user behavior data exists |

---

## MVP Implementation

```typescript
// PostgreSQL full text search with filters
const properties = await prisma.property.findMany({
  where: {
    status: "PUBLISHED",
    isDeleted: false,
    city: filters.city,
    propertyType: filters.type,
    price: {
      gte: filters.minPrice,
      lte: filters.maxPrice,
    },
    OR: [
      { title: { contains: filters.q, mode: "insensitive" } },
      { description: { contains: filters.q, mode: "insensitive" } },
      { address: { contains: filters.q, mode: "insensitive" } },
    ],
  },
  orderBy: { createdAt: "desc" },
  skip: (page - 1) * limit,
  take: limit,
});
```

---

## V2 Ranking Formula Implementation

```typescript
// Weighted ranking score
const rankingScore =
  textRelevance * 0.4 +
  (agentRating / 5) * 0.3 +
  normalizedViews * 0.2 +
  recencyScore * 0.1;
```

---

## AWS OpenSearch Migration Plan (V3)

Step 1: Set up OpenSearch cluster on AWS
Step 2: Sync existing properties to index
Step 3: Add sync hooks on property changes
Step 4: Swap search endpoint to query OpenSearch
Step 5: Keep PostgreSQL as source of truth
Interface stays the same → zero frontend changes
Only the engine underneath changes

---

## Schema Requirements

### Agent Rating (Post-MVP)

```prisma
model AgentProfile {
  id           String  @id @default(cuid())
  userId       String  @unique
  rating       Float   @default(0)
  totalReviews Int     @default(0)
  isVerified   Boolean @default(false)
  user         User    @relation(...)
}

model PropertyReview {
  id         String @id @default(cuid())
  propertyId String
  userId     String
  rating     Int
  comment    String?
  property   Property @relation(...)
  user       User     @relation(...)
}

```
