# Derma360 Architecture

## Guiding Principles

- Security first for all patient data and images
- Modular design so deeper clinical workflows can be added later
- Browser-based frontend for easy clinic adoption
- Clear separation between transactional APIs and heavier image-processing jobs

## Proposed V1 Architecture

```text
Frontend (React app)
    |
    v
Backend API (Node.js / TypeScript)
    |
    +-- PostgreSQL (users, patients, sessions, metadata, audit logs)
    |
    +-- Object Storage (patient image files)
    |
    +-- Background Worker (image processing and comparison jobs)
```

## Components

### Frontend

- React + TypeScript single-page app
- Clinician login
- Patient list and patient detail views
- Capture session creation and upload workflow
- Session timeline and comparison screen

### Backend API

- Auth and session management
- Patient CRUD
- Capture session CRUD
- Image upload orchestration
- Comparison job creation and results retrieval
- Audit logging

### Database

Stores:

- clinics
- users
- patients
- capture sessions
- image metadata
- analysis jobs
- analysis findings
- audit events

### Object Storage

Stores:

- original uploaded images
- derived previews
- future alignment artifacts or masks

### Background Worker

Handles:

- image normalization
- thumbnail generation
- session comparison pipeline
- future lesion matching tasks

## Modular Extension Model

V1 should define a module contract even if only the core module exists at launch.

Example future modules:

- lesion database matching
- mole evolution tracking
- aesthetics tracking
- allergy progression tracking

Each module should be able to:

- register configuration
- expose analysis capabilities
- write findings back to the platform

## Security Model

- All frontend users authenticate before any data access
- Backend enforces authorization checks per clinic and patient
- Images are never exposed through public URLs
- Sensitive actions generate audit events
- Long-running processing should use service-to-service credentials

## Recommended Tech Stack

- Frontend: React, TypeScript, Vite
- Backend: Node.js, TypeScript, NestJS or Fastify
- Database: PostgreSQL
- ORM: Prisma
- Storage: S3-compatible object storage
- Jobs: BullMQ or a queue-backed worker

## Immediate Implementation Order

1. Auth and clinics
2. Patients and capture sessions
3. Secure image upload
4. Timeline and comparison UI
5. Background comparison prototype

