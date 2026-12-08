# Tarmoqda Admin API

Administration API for Tarmoqda, built with TypeScript, Bun, Express, and MongoDB. Route handlers live in `routes/`, with shared service logic in `services/`.

## Local development

Run `bun install`, configure a development database and authentication settings, then run `bun run dev`. See `config.ts` and `middlewares.ts` for configuration. Use development credentials in a local environment file.

## API reference

Base URL: `https://api.tarmoqda.com`

## Authentication

### Web (Cookie)
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password"
}

Response: Sets httpOnly cookie
```

### Mobile (JWT)
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password"
}

Response:
{
  "token": "eyJhbG...",
  "user": { ... }
}
```

Use token in subsequent requests:
```http
Authorization: Bearer eyJhbG...
```

## Endpoints

### GET /api/jobs
List all jobs (public, no auth required)

**Query params:**
- `search` (string): Search query
- `page` (number): Page number, default 1
- `location` (string): Filter by location
- `salary_min` (number): Minimum salary

**Response:**
```json
{
  "jobs": [
    {
      "id": "507f1f77bcf86cd799439011",
      "title": "Software Engineer",
      "company": "Acme Corp",
      "location": "Tashkent",
      "salary": 5000000,
      "posted_at": "2025-10-15T10:30:00Z"
    }
  ],
  "total": 150,
  "page": 1,
  "pages": 8
}
```

### POST /api/jobs/:id/apply
Apply to a job (requires auth)

**Auth:** Required (jobseeker role)

**Body:**
```json
{
  "cover_letter": "I am interested...",
  "resume_url": "https://..."
}
```

**Response:**
```json
{
  "application": {
    "id": "507f1f77bcf86cd799439012",
    "job_id": "507f1f77bcf86cd799439011",
    "status": "pending",
    "created_at": "2025-10-29T12:00:00Z"
  }
}
```

[... continue for all endpoints]
