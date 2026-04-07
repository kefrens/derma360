import type { CaptureSession, CaptureSessionDetail, Clinic, Patient, PatientDetail, User } from "./types";

const API_BASE = "http://127.0.0.1:4000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? `Request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function fetchClinics() {
  return request<{ data: Clinic[] }>("/api/clinics");
}

export async function fetchUsers(clinicId: string) {
  return request<{ data: User[] }>(`/api/users?clinicId=${encodeURIComponent(clinicId)}`);
}

export async function fetchPatients(clinicId: string) {
  return request<{ data: Patient[] }>(`/api/patients?clinicId=${encodeURIComponent(clinicId)}`);
}

export async function fetchPatientDetail(patientId: string) {
  return request<{ data: PatientDetail }>(`/api/patients/${patientId}`);
}

export async function createPatient(payload: Record<string, unknown>) {
  return request<{ data: Patient }>("/api/patients", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export async function createCaptureSession(payload: Record<string, unknown>) {
  return request<{ data: CaptureSession }>("/api/capture-sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export async function updateCaptureSession(sessionId: string, payload: Record<string, unknown>) {
  return request<{ data: CaptureSession }>(`/api/capture-sessions/${sessionId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export async function fetchCaptureSessionDetail(sessionId: string) {
  return request<{ data: CaptureSessionDetail }>(`/api/capture-sessions/${sessionId}`);
}

export async function uploadCaptureImage(sessionId: string, formData: FormData) {
  return request(`/api/capture-sessions/${sessionId}/images`, {
    method: "POST",
    body: formData
  });
}
