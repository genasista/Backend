# Genassista Backend

Backend service for the **Adaptive Unified API**, providing a LMS-neutral contract for **Courses, Users, Assignments, Submissions, and Grades**.  
The API is designed to integrate multiple LMS providers (e.g. Google Classroom, Vklass, Unikum) using a unified schema. LMS-specific fields are preserved losslessly under `meta.lms.fields`.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm (or yarn)
- (Optional) PostgreSQL if you want to test DB connectivity  
  Add `DATABASE_URL` in `.env` (see `.env.example`).

### Installation
Make sure you have Docker installed

```bash
git clone https://genassista-ai@dev.azure.com/genassista-ai/Genassista/_git/backend
cd backend
npm install
docker compose up -d
npm run migrate:latest

```

### If you encounter problems with the database
Make sure you have Docker installed

```bash
npm run migrate:rollback
npm run migrate:latest
```

# Genassista Backend — Local Database Setup

We use PostgreSQL locally (via Docker) to avoid cloud costs during development.  
Knex is used for migrations to ensure everyone’s database schema stays in sync.

---

## Start PostgreSQL
Make sure you have **Docker** installed, then run:

```bash
docker compose up -d


### Run in Development
```bash
npm run dev
```
Server will start at: [http://localhost:3001](http://localhost:3001)

---

## 📚 API Documentation

- Swagger UI: [http://localhost:3001/docs](http://localhost:3001/docs)  
- Raw OpenAPI spec: [http://localhost:3001/openapi.json](http://localhost:3001/openapi.json)  
- Source of truth spec: `api/contracts/openapi.yaml`

---

## 🔑 Endpoints

- `GET /courses` — list courses  
- `GET /users?role=teacher` — list users (filter by role)  
- `GET /assignments?courseId=<id>` — list assignments for a course  
- `GET /grades?assignmentId=<id>` — list grades for an assignment  
- `GET /health` — health probe (skips DB check if no `DATABASE_URL`)  

---

## 🛠 Development

### Generate Artifacts from OpenAPI
```bash
npm run gen:types
```

### Code Quality
```bash
npm run typecheck
npm run lint
```

---

## ⚡ Quick Test with curl
```bash
# Health check
curl.exe -i http://localhost:3001/health

# List courses
curl.exe -i http://localhost:3001/courses

# List users (teachers only)
curl.exe -i "http://localhost:3001/users?role=teacher"

# List assignments for a course
curl.exe -i "http://localhost:3001/assignments?courseId=gc_123"

# List grades for an assignment
curl.exe -i "http://localhost:3001/grades?assignmentId=gc_asg_9"
