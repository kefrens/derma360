export type Clinic = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type User = {
  id: string;
  clinicId: string;
  email: string;
  role: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
};

export type Patient = {
  id: string;
  clinicId: string;
  externalRef?: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  sex?: string;
  ethnicity?: string;
  heightCm?: number;
  weightKg?: number;
  knownConditions?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export type CaptureSession = {
  id: string;
  patientId: string;
  createdByUserId: string;
  capturedAt: string;
  notes?: string;
  status: string;
  sourceType: string;
  reviewSummary?: string;
  comparisonBaselineSessionId?: string;
  comparisonAnnotations?: ComparisonAnnotation[];
  createdAt: string;
  updatedAt: string;
};

export type ComparisonAnnotation = {
  key: string;
  severity: "none" | "watch" | "high";
  note?: string;
};

export type ImageAsset = {
  id: string;
  captureSessionId: string;
  storageKey: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  angleLabel?: string;
  bodyRegion?: string;
  capturedAt: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  publicUrl: string;
};

export type PatientDetail = Patient & {
  captureSessions: CaptureSession[];
};

export type CaptureSessionDetail = CaptureSession & {
  patient: Patient | null;
  imageAssets: ImageAsset[];
};
