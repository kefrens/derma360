# Derma360 Product Spec

## Product Summary

Derma360 is a dermatology imaging platform that helps clinicians capture, organize, and compare full-body photo sessions over time. Its long-term direction includes plugin-style clinical modules for lesion support, mole evolution, aesthetics, and allergy tracking.

## Primary Users

- Dermatologists
- Skin clinics
- Clinical staff assisting with capture workflows

## Secondary Users

- Patients in a future guided self-capture workflow

## V1 Scope

### Included

- Clinician authentication
- Patient record creation and update
- Capture session creation
- Multi-angle image upload
- Timestamped session history
- Session-to-session comparison workflow
- Basic change-review flagging
- Audit logging for sensitive actions

### Excluded

- Patient self-serve capture
- Automated diagnosis
- Social security card integration
- True 3D reconstruction
- Advanced plugin marketplace
- Insurance, billing, or scheduling

## Core User Flows

### 1. Clinician Signs In

1. User opens the browser app.
2. User authenticates with email/password.
3. User lands on the patient list.

### 2. Clinician Creates a Patient

1. User creates a new patient.
2. User enters demographics and clinical notes.
3. Patient profile becomes available for follow-up sessions.

### 3. Clinician Creates a Capture Session

1. User opens a patient profile.
2. User creates a new capture session with date and notes.
3. User uploads multiple body images by angle or body region.
4. System stores images and metadata securely.

### 4. Clinician Compares Sessions

1. User selects two sessions for comparison.
2. System presents aligned images where available.
3. User reviews flagged changes and records observations.

## V1 Success Criteria

- Clinician can manage patient records without manual database work.
- A patient can have multiple capture sessions with stored images.
- A clinician can retrieve and compare prior sessions in under one minute.
- Access to patient images is restricted to authenticated, authorized users.
- All patient and image access is audit logged.

## Security and Privacy Requirements

- Authentication required for all clinical users
- Role-based access to patient data
- Signed or protected access to stored image files
- Audit logs for view, upload, and update events
- Encryption in transit
- Encryption at rest for image storage where supported

## Key Risks

- Reliable alignment of images between sessions
- Performance and cost of image storage
- Privacy and regulatory obligations
- UX complexity during capture and comparison

## Recommended Next Build Step

Implement the backend domain and API for users, patients, capture sessions, and images before starting advanced visual analysis.

