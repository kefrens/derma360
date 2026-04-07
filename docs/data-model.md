# Derma360 Data Model

## Core Entities

### Clinic

- `id`
- `name`
- `createdAt`
- `updatedAt`

### User

- `id`
- `clinicId`
- `email`
- `passwordHash`
- `role`
- `displayName`
- `createdAt`
- `updatedAt`

### Patient

- `id`
- `clinicId`
- `externalRef`
- `firstName`
- `lastName`
- `dateOfBirth`
- `sex`
- `ethnicity`
- `heightCm`
- `weightKg`
- `knownConditions`
- `notes`
- `createdAt`
- `updatedAt`

### Consent

- `id`
- `patientId`
- `consentType`
- `status`
- `grantedAt`
- `revokedAt`
- `notes`

### CaptureSession

- `id`
- `patientId`
- `createdByUserId`
- `capturedAt`
- `notes`
- `status`
- `sourceType`

### ImageAsset

- `id`
- `captureSessionId`
- `storageKey`
- `originalFilename`
- `mimeType`
- `width`
- `height`
- `angleLabel`
- `bodyRegion`
- `capturedAt`
- `uploadedAt`

### AnalysisRun

- `id`
- `patientId`
- `baseSessionId`
- `targetSessionId`
- `moduleKey`
- `status`
- `startedAt`
- `completedAt`

### AnalysisFinding

- `id`
- `analysisRunId`
- `findingType`
- `severity`
- `summary`
- `bodyRegion`
- `metadataJson`

### AuditEvent

- `id`
- `clinicId`
- `userId`
- `eventType`
- `entityType`
- `entityId`
- `metadataJson`
- `createdAt`

## Relationships

- A `Clinic` has many `Users`.
- A `Clinic` has many `Patients`.
- A `Patient` has many `CaptureSessions`.
- A `CaptureSession` has many `ImageAssets`.
- A `Patient` has many `Consents`.
- An `AnalysisRun` compares two sessions.
- An `AnalysisRun` produces many `AnalysisFindings`.

## Notes

- `sourceType` should distinguish smartphone, DSLR, and hardware rig capture.
- `angleLabel` should stay flexible because capture protocols will evolve.
- `metadataJson` can hold early experimental fields before they stabilize into columns.

