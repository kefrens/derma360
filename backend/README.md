# Backend

API and processing entry point for Derma360.

Planned V1 responsibilities:

- Authentication
- Patient management
- Capture sessions
- Secure image upload
- Comparison job orchestration
- Audit logging

## Current Foundation

- Express API
- JSON-backed local datastore for development
- Prisma schema draft for future relational migration
- Patient CRUD
- Capture session CRUD
- Local image upload and download
- Persistent session review notes via capture session updates
- Audit event persistence

## Local Setup

1. `npm install`
2. `npm --workspace backend run seed`
3. `npm --workspace backend run dev`

## Upload Endpoints

- `POST /api/capture-sessions/:id/images` with multipart form field `image`
- `GET /api/capture-sessions/:id/images`
- `GET /api/image-assets/:id/download`

Uploaded files are stored locally under `backend/storage/uploads/` during development.
