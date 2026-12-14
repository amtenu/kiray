# Kiray ኪራይ

**A real estate marketplace for Calgary, built for newcomers.**

Kiray helps people find a home in Calgary. Today it does the core of that: you
browse real listings, search and filter them, open a listing to see its photos
and details. Under the hood it has an automated image pipeline on AWS that
validates, moderates, and resizes every uploaded photo. (*Kiray* means "rent"
in Tigrinya; *delala* — the idea behind where it's going — means broker.)

---

## Why I built it

I'm a recent immigrant. When you arrive somewhere new, housing is the first
thing you have to solve — before a job, before anything — and it's also where
newcomers get scammed the most. The existing tools assume you already know the
city, the neighbourhoods, and the local terms. I didn't. So I started building
the thing I wished I'd had: a marketplace that's simpler and built for Calgary
specifically. It's a portfolio project, but the problem is real and personal,
and that's what keeps me on it on overnight shifts.

---

## Architecture

The image upload pipeline is the most involved part today:

```
Browser
  │  1. request upload URLs
  ▼
NestJS API ──────────► returns S3 presigned URLs
  │                         │
  │  2. PUT image directly  │  (bytes never touch the API server)
  ▼                         ▼
                          S3 (ca-central-1)
                            │
  3. confirm upload         │
  ▼                         ▼
NestJS API ──► AWS Step Functions
                  │
                  ├─► validate-image      (type / size / not corrupt)
                  ├─► scan-content        (Rekognition, us-east-1)
                  ├─► [ thumbnail | medium ]  (Sharp, run in parallel)
                  ├─► update-database ──► webhook ──► NestJS ──► PostgreSQL
                  └─► notify-user         (SES email)

   on rejection ─► handle-rejection
   on error     ─► handle-failure
```

The rest of the API (auth, property CRUD, search) is a standard NestJS +
PostgreSQL + Redis stack. The frontend is a Next.js app that reads from the API.

---

## Tech stack

| Area           | Built and working                        | Planned / roadmap             |
|----------------|------------------------------------------|-------------------------------|
| Backend        | NestJS, TypeScript                       | —                             |
| Database / ORM | PostgreSQL, Prisma                       | —                             |
| Cache          | Redis                                    | —                             |
| Frontend       | Next.js, Tailwind CSS                    | —                             |
| Storage        | AWS S3                                    | CloudFront CDN                |
| Image pipeline | AWS Step Functions, Lambda (Node.js)      | Bedrock photo analysis        |
| Content safety | Amazon Rekognition                        | —                             |
| Email          | Amazon SES (wired, needs verified sender) | —                             |
| Auth           | JWT with refresh tokens                   | —                             |
| Testing        | Jest (111 tests)                          | Supertest e2e coverage        |
| CI/CD          | GitHub Actions                            | —                             |
| Local infra    | Docker Compose                            | —                             |
| Hosting        | local                                     | AWS ECS Fargate               |
| IaC            | AWS CLI scripts                           | Terraform                     |
| AI             | —                                         | Natural-language search (Bedrock) |
| Monorepo       | Turborepo + pnpm                          | —                             |

---

## Key engineering decisions

**Direct-to-S3 uploads via presigned URLs.** The browser uploads straight to
S3; image bytes never pass through the NestJS server. No memory pressure under
concurrent uploads, and it scales without changes. The cost is a two-step flow
(get URL → confirm).

**Step Functions instead of one big Lambda.** Each stage is its own function
with its own retry and catch behaviour, and I can see exactly which step an
execution died on in the console. A single Lambda would have been less setup but
a black box to debug. For a pipeline with this many failure paths, visibility
won.

**JavaScript Lambdas on nodejs16.x.** The project is TypeScript, but Lambda
needs a build step for TS and these functions are short. I first deployed on
nodejs18.x, which dropped the bundled aws-sdk v2 and crashed every function on
import. To ship I dropped to nodejs16.x. That's debt I'm aware of — migrating to
aws-sdk v3 + nodejs18.x is on the roadmap.

**Sharp as a Docker-built Lambda layer.** Installing Sharp on macOS produced a
Darwin binary that failed with `invalid ELF header` on Lambda. I rebuilt it
inside the Amazon Linux build image so the native binary matches the runtime,
and shared it as a layer across both resize functions.

**Rekognition in us-east-1, everything else in ca-central-1.** Rekognition
isn't available in the Canadian region. Rather than move the whole stack, the
Lambda reads the image from the Canadian S3 bucket and sends the bytes to
Rekognition in us-east-1. Images stay in Canada; only the moderation call
leaves.

**Webhook pattern: Lambda → NestJS → DB.** Lambdas never touch Postgres
directly. They call a NestJS webhook (guarded by a shared secret that fails
closed) and NestJS owns Prisma and the connection pool. Keeps DB credentials out
of Lambda and avoids connection-pool problems.

---

## Status

**Working today**
- Auth (JWT with refresh tokens), fail-closed on a missing secret
- Property CRUD with slugs, soft deletes, pagination
- Property search with filters and Redis caching
- Image pipeline (validate → moderate → resize → store), each function tested
  live in AWS
- Next.js frontend: landing → search → listing detail, with photos
- 111 tests, GitHub Actions CI

**Honest caveats**
- The full Step Functions chain hasn't been run end-to-end against a deployed
  API yet (Lambda can't reach localhost); each piece was tested in isolation
- The frontend currently points at `localhost:3001`; moving that to an env var
  is the first step before deploying
- Not yet deployed to a public URL

**Next**
- Deploy (frontend + API + database)
- Natural-language search — describe a home in plain words, get real matching
  listings (the AI layer; nothing built yet)

---

## Running locally

```bash
# 1. Install dependencies
pnpm install

# 2. Start Postgres + Redis
docker compose up -d

# 3. Set up and seed the database
cd apps/api
npx prisma migrate dev
npx prisma db seed

# 4. Run the API (needs a .env — see apps/api/.env.example)
pnpm run start:dev            # http://localhost:3001, docs at /api/docs

# 5. In another terminal, run the frontend
cd apps/web
pnpm dev                      # http://localhost:3000
```

---

## License

MIT
