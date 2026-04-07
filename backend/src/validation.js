import { z } from "zod";

const optionalTrimmedText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const createPatientSchema = z.object({
  clinicId: z.string().min(1),
  externalRef: optionalTrimmedText,
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  dateOfBirth: z.iso.datetime().optional(),
  sex: optionalTrimmedText,
  ethnicity: optionalTrimmedText,
  heightCm: z.number().positive().optional(),
  weightKg: z.number().positive().optional(),
  knownConditions: optionalTrimmedText,
  notes: optionalTrimmedText
});

export const updatePatientSchema = createPatientSchema.partial();

export const createCaptureSessionSchema = z.object({
  patientId: z.string().min(1),
  createdByUserId: z.string().min(1),
  capturedAt: z.iso.datetime(),
  notes: optionalTrimmedText,
  status: z.enum(["DRAFT", "READY", "REVIEWED"]).optional(),
  sourceType: z.enum(["SMARTPHONE", "DSLR", "HARDWARE_RIG"]),
  reviewSummary: optionalTrimmedText,
  comparisonBaselineSessionId: optionalTrimmedText,
  comparisonAnnotations: z
    .array(
      z.object({
        key: z.string().trim().min(1),
        severity: z.enum(["none", "watch", "high"]),
        note: optionalTrimmedText
      })
    )
    .optional()
});

export const updateCaptureSessionSchema = createCaptureSessionSchema.partial();

export const createImageAssetMetadataSchema = z.object({
  angleLabel: optionalTrimmedText,
  bodyRegion: optionalTrimmedText,
  capturedAt: z.iso.datetime().optional(),
  notes: optionalTrimmedText
});
