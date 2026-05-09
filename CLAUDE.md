# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Full-stack ATS (Applicant Tracking System) called LTI — React frontend + Express/Node.js backend with Prisma ORM and PostgreSQL.

## Commands

### Backend (`cd backend`)
```bash
npm run dev        # Dev server with ts-node-dev (auto-restart)
npm run build      # Compile TypeScript to dist/
npm start          # Run compiled server (node dist/index.js)
npm test           # Run all Jest tests
npm run prisma:generate   # Regenerate Prisma client after schema changes
```

### Frontend (`cd frontend`)
```bash
npm start          # Dev server on http://localhost:3000
npm run build      # Production build
npm test           # Run Jest tests (react-scripts)
```

### Database
```bash
docker-compose up -d    # Start PostgreSQL on port 5432
```
Run from repo root. Credentials are in `backend/.env`. After schema changes, run migrations manually via Prisma CLI.

### Running a single test (backend)
```bash
cd backend && npx jest src/application/services/candidateService.test.ts
```

## Architecture

**Backend** follows clean/layered architecture:
- `presentation/controllers/` — HTTP request handling, maps to status codes
- `application/services/` — Business logic; services throw descriptive errors caught by controllers
- `domain/models/` — Prisma-based domain entities (Candidate, Position, Application, Interview, etc.)
- `routes/` — Express routers that wire controllers to endpoints

**Frontend** is a Create React App (TypeScript) project:
- `src/components/` — UI components; mix of `.tsx` and `.js` (both are in use)
- `src/services/candidateService.js` — Axios-based API calls to backend

**API communication:**
- Frontend talks to `http://localhost:3010` (backend)
- Backend accepts CORS from `http://localhost:3000` (frontend)
- Key endpoints: `POST /candidates`, `GET /candidates/:id`, `PUT /candidates/:id`, `POST /upload`, `GET /position`

**File uploads:** Multer middleware on the backend; `FileUploader.js` on frontend sends multipart to `/upload`.

## Key Tech

| Layer | Stack |
|---|---|
| Frontend | React 18, TypeScript, Bootstrap 5, react-router-dom 6, react-datepicker |
| Backend | Express 4, TypeScript, Prisma 5, multer, Swagger (api-spec.yaml) |
| Database | PostgreSQL (Docker), 12 Prisma models |
| Testing | Jest + ts-jest (backend), @testing-library/react (frontend) |

## Database Schema

12 models: `Candidate`, `Education`, `WorkExperience`, `Resume`, `Company`, `Employee`, `InterviewType`, `InterviewFlow`, `InterviewStep`, `Position`, `Application`, `Interview`. Schema is in `backend/prisma/schema.prisma`. Seed data in `backend/prisma/seed.ts`.

## Code Style

Backend: ESLint + Prettier (single quotes, trailing commas). Run `npx prettier --write .` from `backend/` to format.

Frontend: Mixed JS/TS — new components can be `.tsx`; existing `.js` components are valid and should not be force-converted.
