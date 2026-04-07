# Derma360

Derma360 is a dermatology platform for longitudinal skin imaging. The product vision is to combine patient management, repeatable body-image capture, body mapping, and change detection so clinicians can review skin evolution over time.

## V1 Goal

Deliver a secure web application that lets a clinician:

- sign in
- create and manage patients
- create a capture session
- upload multi-angle patient images
- compare sessions over time
- review suspected visual changes

## Repository Structure

```text
backend/          API, auth, patient records, capture sessions, uploads
frontend/         Browser app for clinicians
packages/shared/  Shared types and domain contracts
docs/             Product, architecture, and data model docs
infra/            Deployment and environment placeholders
```

## First Milestones

1. Set up authentication and clinic/user management.
2. Create patient CRUD and capture session CRUD.
3. Support secure image upload and retrieval.
4. Build a timeline and comparison workflow in the frontend.
5. Add a first image-alignment and change-review prototype.

## Run Locally

1. Install workspace dependencies:

```powershell
npm install
```

2. Seed the backend demo data:

```powershell
npm --workspace backend run seed
```

3. Start both apps together:

```powershell
npm run dev
```

Alternative: start them separately in two terminals.

```powershell
npm --workspace backend run dev
npm --workspace frontend run dev
```

4. Open the app in your browser:

- Frontend: `http://127.0.0.1:5173`
- Backend API: `http://127.0.0.1:4000`

### Demo Data

- Clinic: `demo-clinic`
- User: `demo-clinician`
- Email: `clinician@derma360.local`

## Current Status

- Product one-pager generated
- Initial repository scaffold created
- V1 documentation drafted

See [docs/product-spec.md](docs/product-spec.md), [docs/architecture.md](docs/architecture.md), and [docs/data-model.md](docs/data-model.md) for the working baseline.
