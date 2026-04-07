import cors from "cors";
import express from "express";
import multer from "multer";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { writeAuditEvent } from "./audit.js";
import { prisma } from "./db.js";
import { buildStoredFilePath, ensureStoragePath, storageRoot } from "./storage.js";
import {
  createCaptureSessionSchema,
  createImageAssetMetadataSchema,
  createPatientSchema,
  updateCaptureSessionSchema,
  updatePatientSchema
} from "./validation.js";

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(storageRoot));

function validate(schema, payload) {
  const result = schema.safeParse(payload);
  if (!result.success) {
    return {
      ok: false,
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message
      }))
    };
  }

  return { ok: true, data: result.data };
}

function toPatientResponse(patient) {
  return {
    ...patient,
    dateOfBirth: patient.dateOfBirth ?? null,
    createdAt: patient.createdAt,
    updatedAt: patient.updatedAt
  };
}

function toCaptureSessionResponse(session) {
  return {
    ...session,
    capturedAt: session.capturedAt,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt
  };
}

function toImageAssetResponse(asset) {
  return {
    ...asset,
    publicUrl: `/uploads/${asset.storageKey.replaceAll("\\", "/")}`
  };
}

const upload = multer({
  storage: multer.diskStorage({
    destination: async (req, _file, callback) => {
      try {
        const directory = await ensureStoragePath(req.params.id);
        callback(null, directory);
      } catch (error) {
        callback(error);
      }
    },
    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname);
      callback(null, `${Date.now()}-${randomUUID()}${extension}`);
    }
  }),
  limits: {
    fileSize: 15 * 1024 * 1024
  }
});

app.get("/health", async (_req, res) => {
  const [clinicCount, patientCount, captureSessionCount] = await Promise.all([
    prisma.clinic.count(),
    prisma.patient.count(),
    prisma.captureSession.count()
  ]);

  res.json({
    ok: true,
    service: "derma360-backend",
    clinicCount,
    patientCount,
    captureSessionCount
  });
});

app.get("/api/clinics", async (_req, res) => {
  const clinics = await prisma.clinic.findMany({
    orderBy: { createdAt: "asc" }
  });

  res.json({ data: clinics });
});

app.get("/api/users", async (req, res) => {
  const clinicId = typeof req.query.clinicId === "string" ? req.query.clinicId : undefined;
  const users = await prisma.user.findMany({
    where: clinicId ? { clinicId } : undefined,
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      clinicId: true,
      email: true,
      role: true,
      displayName: true,
      createdAt: true,
      updatedAt: true
    }
  });

  res.json({ data: users });
});

app.get("/api/patients", async (req, res) => {
  const clinicId = typeof req.query.clinicId === "string" ? req.query.clinicId : undefined;
  const patients = await prisma.patient.findMany({
    where: clinicId ? { clinicId } : undefined,
    orderBy: { createdAt: "desc" }
  });

  res.json({ data: patients.map(toPatientResponse) });
});

app.get("/api/patients/:id", async (req, res) => {
  const patient = await prisma.patient.findUnique({
    where: { id: req.params.id },
    include: {
      captureSessions: {
        orderBy: { capturedAt: "desc" }
      }
    }
  });

  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.json({
    data: {
      ...toPatientResponse(patient),
      captureSessions: patient.captureSessions.map(toCaptureSessionResponse)
    }
  });
});

app.post("/api/patients", async (req, res) => {
  const parsed = validate(createPatientSchema, req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: "Invalid patient payload", issues: parsed.issues });
    return;
  }

  const clinic = await prisma.clinic.findUnique({
    where: { id: parsed.data.clinicId }
  });

  if (!clinic) {
    res.status(404).json({ error: "Clinic not found" });
    return;
  }

  const patient = await prisma.patient.create({
    data: {
      ...parsed.data,
      dateOfBirth: parsed.data.dateOfBirth ?? null
    }
  });

  await writeAuditEvent({
    clinicId: patient.clinicId,
    eventType: "patient.created",
    entityType: "Patient",
    entityId: patient.id,
    metadata: { patientId: patient.id }
  });

  res.status(201).json({ data: toPatientResponse(patient) });
});

app.patch("/api/patients/:id", async (req, res) => {
  const parsed = validate(updatePatientSchema, req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: "Invalid patient payload", issues: parsed.issues });
    return;
  }

  const existing = await prisma.patient.findUnique({
    where: { id: req.params.id }
  });

  if (!existing) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  const patient = await prisma.patient.update({
    where: { id: req.params.id },
    data: {
      ...parsed.data,
      dateOfBirth:
        parsed.data.dateOfBirth === undefined
          ? undefined
          : parsed.data.dateOfBirth
            ? parsed.data.dateOfBirth
            : null
    }
  });

  await writeAuditEvent({
    clinicId: patient.clinicId,
    eventType: "patient.updated",
    entityType: "Patient",
    entityId: patient.id,
    metadata: { patientId: patient.id }
  });

  res.json({ data: toPatientResponse(patient) });
});

app.get("/api/capture-sessions", async (req, res) => {
  const patientId = typeof req.query.patientId === "string" ? req.query.patientId : undefined;
  const sessions = await prisma.captureSession.findMany({
    where: patientId ? { patientId } : undefined,
    orderBy: { capturedAt: "desc" }
  });

  res.json({ data: sessions.map(toCaptureSessionResponse) });
});

app.get("/api/capture-sessions/:id", async (req, res) => {
  const session = await prisma.captureSession.findUnique({
    where: { id: req.params.id },
    include: {
      patient: true,
      imageAssets: {
        orderBy: { createdAt: "asc" }
      }
    }
  });

  if (!session) {
    res.status(404).json({ error: "Capture session not found" });
    return;
  }

  res.json({
    data: {
      ...toCaptureSessionResponse(session),
      patient: session.patient ? toPatientResponse(session.patient) : null,
      imageAssets: session.imageAssets.map(toImageAssetResponse)
    }
  });
});

app.post("/api/capture-sessions", async (req, res) => {
  const parsed = validate(createCaptureSessionSchema, req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: "Invalid capture session payload", issues: parsed.issues });
    return;
  }

  const [patient, user] = await Promise.all([
    prisma.patient.findUnique({ where: { id: parsed.data.patientId } }),
    prisma.user.findUnique({ where: { id: parsed.data.createdByUserId } })
  ]);

  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const session = await prisma.captureSession.create({
    data: {
      ...parsed.data,
      capturedAt: parsed.data.capturedAt
    }
  });

  await writeAuditEvent({
    clinicId: patient.clinicId,
    userId: user.id,
    eventType: "captureSession.created",
    entityType: "CaptureSession",
    entityId: session.id,
    metadata: { patientId: patient.id, captureSessionId: session.id }
  });

  res.status(201).json({ data: toCaptureSessionResponse(session) });
});

app.patch("/api/capture-sessions/:id", async (req, res) => {
  const parsed = validate(updateCaptureSessionSchema, req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: "Invalid capture session payload", issues: parsed.issues });
    return;
  }

  const existing = await prisma.captureSession.findUnique({
    where: { id: req.params.id },
    include: {
      patient: true
    }
  });

  if (!existing) {
    res.status(404).json({ error: "Capture session not found" });
    return;
  }

  const session = await prisma.captureSession.update({
    where: { id: req.params.id },
    data: {
      ...parsed.data,
      capturedAt: parsed.data.capturedAt ? parsed.data.capturedAt : undefined
    }
  });

  await writeAuditEvent({
    clinicId: existing.patient.clinicId,
    userId: session.createdByUserId,
    eventType: "captureSession.updated",
    entityType: "CaptureSession",
    entityId: session.id,
    metadata: { patientId: session.patientId, captureSessionId: session.id }
  });

  res.json({ data: toCaptureSessionResponse(session) });
});

app.get("/api/capture-sessions/:id/images", async (req, res) => {
  const session = await prisma.captureSession.findUnique({
    where: { id: req.params.id }
  });

  if (!session) {
    res.status(404).json({ error: "Capture session not found" });
    return;
  }

  const imageAssets = await prisma.imageAsset.findMany({
    where: { captureSessionId: req.params.id },
    orderBy: { createdAt: "asc" }
  });

  res.json({ data: imageAssets.map(toImageAssetResponse) });
});

app.post("/api/capture-sessions/:id/images", upload.single("image"), async (req, res) => {
  const session = await prisma.captureSession.findUnique({
    where: { id: req.params.id },
    include: {
      patient: true
    }
  });

  if (!session) {
    res.status(404).json({ error: "Capture session not found" });
    return;
  }

  if (!req.file) {
    res.status(400).json({ error: "Image file is required" });
    return;
  }

  const parsed = validate(createImageAssetMetadataSchema, req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: "Invalid image metadata payload", issues: parsed.issues });
    return;
  }

  const imageAsset = await prisma.imageAsset.create({
    data: {
      captureSessionId: req.params.id,
      storageKey: path.join(req.params.id, req.file.filename),
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      angleLabel: parsed.data.angleLabel,
      bodyRegion: parsed.data.bodyRegion,
      capturedAt: parsed.data.capturedAt ?? session.capturedAt,
      notes: parsed.data.notes
    }
  });

  await writeAuditEvent({
    clinicId: session.patient.clinicId,
    userId: session.createdByUserId,
    eventType: "imageAsset.created",
    entityType: "ImageAsset",
    entityId: imageAsset.id,
    metadata: {
      patientId: session.patientId,
      captureSessionId: session.id,
      imageAssetId: imageAsset.id
    }
  });

  res.status(201).json({ data: toImageAssetResponse(imageAsset) });
});

app.get("/api/image-assets/:id/download", async (req, res) => {
  const imageAsset = await prisma.imageAsset.findUnique({
    where: { id: req.params.id }
  });

  if (!imageAsset) {
    res.status(404).json({ error: "Image asset not found" });
    return;
  }

  res.download(buildStoredFilePath(imageAsset.storageKey), imageAsset.originalFilename);
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});

const server = app.listen(port, () => {
  console.log(`Derma360 backend listening on port ${port}`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});
