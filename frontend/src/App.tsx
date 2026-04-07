import { FormEvent, useEffect, useMemo, useState } from "react";

import {
  createCaptureSession,
  createPatient,
  fetchCaptureSessionDetail,
  fetchClinics,
  fetchPatientDetail,
  fetchPatients,
  fetchUsers,
  updateCaptureSession,
  uploadCaptureImage
} from "./api";
import type { CaptureSessionDetail, Clinic, ComparisonAnnotation, Patient, PatientDetail, User } from "./types";

type Status = {
  tone: "neutral" | "success" | "error";
  message: string;
};

const initialPatientForm = {
  firstName: "",
  lastName: "",
  sex: "",
  ethnicity: "",
  knownConditions: "",
  notes: ""
};

const initialSessionForm = {
  capturedAt: new Date().toISOString().slice(0, 16),
  sourceType: "SMARTPHONE",
  status: "READY",
  notes: ""
};

export default function App() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [patientDetail, setPatientDetail] = useState<PatientDetail | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [sessionDetail, setSessionDetail] = useState<CaptureSessionDetail | null>(null);
  const [compareSessionId, setCompareSessionId] = useState("");
  const [compareSessionDetail, setCompareSessionDetail] = useState<CaptureSessionDetail | null>(null);
  const [patientForm, setPatientForm] = useState(initialPatientForm);
  const [sessionForm, setSessionForm] = useState(initialSessionForm);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadAngleLabel, setUploadAngleLabel] = useState("front");
  const [uploadBodyRegion, setUploadBodyRegion] = useState("torso");
  const [reviewSummary, setReviewSummary] = useState("");
  const [comparisonAnnotations, setComparisonAnnotations] = useState<Record<string, ComparisonAnnotation>>({});
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isSavingPatient, setIsSavingPatient] = useState(false);
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingReview, setIsSavingReview] = useState(false);
  const [status, setStatus] = useState<Status>({ tone: "neutral", message: "Ready for the first capture." });

  useEffect(() => {
    void bootstrap();
  }, []);

  useEffect(() => {
    if (!selectedClinicId) {
      return;
    }

    void Promise.all([loadPatients(selectedClinicId), loadUsers(selectedClinicId)]);
  }, [selectedClinicId]);

  useEffect(() => {
    if (!selectedPatientId) {
      setPatientDetail(null);
      setSelectedSessionId("");
      setSessionDetail(null);
      setCompareSessionId("");
      setCompareSessionDetail(null);
      return;
    }

    void loadPatientDetail(selectedPatientId);
  }, [selectedPatientId]);

  useEffect(() => {
    if (!selectedSessionId) {
      setSessionDetail(null);
      return;
    }

    void loadSessionDetail(selectedSessionId);
  }, [selectedSessionId]);

  useEffect(() => {
    if (!compareSessionId || compareSessionId === selectedSessionId) {
      setCompareSessionDetail(null);
      return;
    }

    void loadCompareSessionDetail(compareSessionId);
  }, [compareSessionId, selectedSessionId]);

  const activeUser = useMemo(
    () => users.find((user) => user.id === selectedUserId) ?? null,
    [users, selectedUserId]
  );

  async function bootstrap() {
    try {
      const clinicResponse = await fetchClinics();
      setClinics(clinicResponse.data);
      const clinicId = clinicResponse.data[0]?.id ?? "";
      setSelectedClinicId(clinicId);
      setStatus({ tone: "neutral", message: "Connected to the local Derma360 backend." });
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    } finally {
      setIsBootstrapping(false);
    }
  }

  async function loadUsers(clinicId: string) {
    try {
      const response = await fetchUsers(clinicId);
      setUsers(response.data);
      setSelectedUserId((current) => current || response.data[0]?.id || "");
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    }
  }

  async function loadPatients(clinicId: string) {
    try {
      const response = await fetchPatients(clinicId);
      setPatients(response.data);
      setSelectedPatientId((current) => current || response.data[0]?.id || "");
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    }
  }

  async function loadPatientDetail(patientId: string) {
    try {
      const response = await fetchPatientDetail(patientId);
      setPatientDetail(response.data);
      const firstSessionId = response.data.captureSessions[0]?.id ?? "";
      const secondSessionId = response.data.captureSessions.find((session) => session.id !== firstSessionId)?.id ?? "";
      setSelectedSessionId((current) => current || firstSessionId);
      setCompareSessionId((current) => {
        if (current && current !== firstSessionId) {
          return current;
        }
        return secondSessionId;
      });
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    }
  }

  async function loadSessionDetail(sessionId: string) {
    try {
      const response = await fetchCaptureSessionDetail(sessionId);
      setSessionDetail(response.data);
      setReviewSummary(response.data.reviewSummary ?? "");
      const annotationMap = Object.fromEntries(
        (response.data.comparisonAnnotations ?? []).map((annotation) => [annotation.key, annotation])
      );
      setComparisonAnnotations(annotationMap);
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    }
  }

  async function loadCompareSessionDetail(sessionId: string) {
    try {
      const response = await fetchCaptureSessionDetail(sessionId);
      setCompareSessionDetail(response.data);
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    }
  }

  async function handleCreatePatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedClinicId) {
      setStatus({ tone: "error", message: "Select a clinic before creating a patient." });
      return;
    }

    setIsSavingPatient(true);
    try {
      const response = await createPatient({
        clinicId: selectedClinicId,
        ...patientForm
      });
      setPatientForm(initialPatientForm);
      await loadPatients(selectedClinicId);
      setSelectedPatientId(response.data.id);
      setStatus({ tone: "success", message: `Patient ${response.data.firstName} ${response.data.lastName} created.` });
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    } finally {
      setIsSavingPatient(false);
    }
  }

  async function handleCreateSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPatientId || !selectedUserId) {
      setStatus({ tone: "error", message: "Choose a patient and clinician before creating a session." });
      return;
    }

    setIsSavingSession(true);
    try {
      const response = await createCaptureSession({
        patientId: selectedPatientId,
        createdByUserId: selectedUserId,
        capturedAt: new Date(sessionForm.capturedAt).toISOString(),
        sourceType: sessionForm.sourceType,
        status: sessionForm.status,
        notes: sessionForm.notes
      });
      setSessionForm(initialSessionForm);
      await loadPatientDetail(selectedPatientId);
      setSelectedSessionId(response.data.id);
      setCompareSessionId((current) => current || patientDetail?.captureSessions[0]?.id || "");
      setStatus({ tone: "success", message: "Capture session created and ready for image upload." });
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    } finally {
      setIsSavingSession(false);
    }
  }

  const comparisonRows = useMemo(() => {
    if (!sessionDetail || !compareSessionDetail) {
      return [];
    }

    const currentImages = new Map(
      sessionDetail.imageAssets.map((image) => [buildComparisonKey(image), image] as const)
    );
    const compareImages = new Map(
      compareSessionDetail.imageAssets.map((image) => [buildComparisonKey(image), image] as const)
    );

    const orderedKeys = Array.from(new Set([...currentImages.keys(), ...compareImages.keys()])).sort();

    return orderedKeys.map((key) => ({
      key,
      current: currentImages.get(key) ?? null,
      baseline: compareImages.get(key) ?? null
    }));
  }, [compareSessionDetail, sessionDetail]);

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSessionId || !uploadFile) {
      setStatus({ tone: "error", message: "Select a session and choose an image file first." });
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.set("image", uploadFile);
      formData.set("angleLabel", uploadAngleLabel);
      formData.set("bodyRegion", uploadBodyRegion);
      formData.set("notes", `${uploadAngleLabel} ${uploadBodyRegion} upload`);

      await uploadCaptureImage(selectedSessionId, formData);
      await loadSessionDetail(selectedSessionId);
      setUploadFile(null);
      setStatus({ tone: "success", message: "Image uploaded to the selected capture session." });
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSaveReview() {
    if (!selectedSessionId) {
      setStatus({ tone: "error", message: "Select a current session before saving review notes." });
      return;
    }

    setIsSavingReview(true);
    try {
      await updateCaptureSession(selectedSessionId, {
        reviewSummary: reviewSummary.trim() || undefined,
        comparisonBaselineSessionId: compareSessionId || undefined,
        comparisonAnnotations: Object.values(comparisonAnnotations)
          .filter((annotation) => annotation.severity !== "none" || annotation.note?.trim())
          .map((annotation) => ({
            key: annotation.key,
            severity: annotation.severity,
            note: annotation.note?.trim() || undefined
          })),
        status: sessionDetail?.status ?? "READY"
      });
      await loadSessionDetail(selectedSessionId);
      setStatus({ tone: "success", message: "Comparison review saved to the current capture session." });
    } catch (error) {
      setStatus({ tone: "error", message: getErrorMessage(error) });
    } finally {
      setIsSavingReview(false);
    }
  }

  return (
    <div className="app-shell">
      <div className="aurora aurora-left" />
      <div className="aurora aurora-right" />
      <header className="hero">
        <div>
          <p className="eyebrow">Derma360 clinician console</p>
          <h1>Build the longitudinal dermatology workflow before the AI layer.</h1>
          <p className="hero-copy">
            Create patients, open capture sessions, and ingest timestamped body images into a review-ready timeline.
          </p>
        </div>
        <div className="hero-card">
          <span className="hero-card-label">Live status</span>
          <strong>{isBootstrapping ? "Bootstrapping local backend..." : "Connected"}</strong>
          <span className={`status-pill status-${status.tone}`}>{status.message}</span>
        </div>
      </header>

      <main className="workspace-grid">
        <section className="panel stack-panel">
          <div className="panel-header">
            <h2>Workspace</h2>
            <span>{clinics.length} clinic{clinics.length === 1 ? "" : "s"}</span>
          </div>
          <label className="field">
            <span>Clinic</span>
            <select value={selectedClinicId} onChange={(event) => setSelectedClinicId(event.target.value)}>
              {clinics.map((clinic) => (
                <option key={clinic.id} value={clinic.id}>
                  {clinic.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Acting clinician</span>
            <select value={selectedUserId} onChange={(event) => setSelectedUserId(event.target.value)}>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.displayName} ({user.role})
                </option>
              ))}
            </select>
          </label>
          <div className="metric-strip">
            <div className="metric-card">
              <strong>{patients.length}</strong>
              <span>Patients</span>
            </div>
            <div className="metric-card">
              <strong>{patientDetail?.captureSessions.length ?? 0}</strong>
              <span>Sessions</span>
            </div>
            <div className="metric-card">
              <strong>{sessionDetail?.imageAssets.length ?? 0}</strong>
              <span>Images</span>
            </div>
          </div>
          <div className="panel-subsection">
            <div className="panel-header">
              <h3>Patients</h3>
            </div>
            <div className="patient-list">
              {patients.map((patient) => {
                const isActive = patient.id === selectedPatientId;
                return (
                  <button
                    key={patient.id}
                    type="button"
                    className={`patient-card ${isActive ? "active" : ""}`}
                    onClick={() => setSelectedPatientId(patient.id)}
                  >
                    <strong>{patient.firstName} {patient.lastName}</strong>
                    <span>{patient.sex || "Unspecified"}{patient.notes ? ` - ${patient.notes}` : ""}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="panel stack-panel">
          <div className="panel-header">
            <h2>Patient intake</h2>
            <span>{selectedClinicId || "No clinic selected"}</span>
          </div>
          <form className="form-grid" onSubmit={handleCreatePatient}>
            <label className="field">
              <span>First name</span>
              <input value={patientForm.firstName} onChange={(event) => setPatientForm({ ...patientForm, firstName: event.target.value })} required />
            </label>
            <label className="field">
              <span>Last name</span>
              <input value={patientForm.lastName} onChange={(event) => setPatientForm({ ...patientForm, lastName: event.target.value })} required />
            </label>
            <label className="field">
              <span>Sex</span>
              <input value={patientForm.sex} onChange={(event) => setPatientForm({ ...patientForm, sex: event.target.value })} placeholder="F / M / Other" />
            </label>
            <label className="field">
              <span>Ethnicity</span>
              <input value={patientForm.ethnicity} onChange={(event) => setPatientForm({ ...patientForm, ethnicity: event.target.value })} />
            </label>
            <label className="field field-wide">
              <span>Known conditions</span>
              <input value={patientForm.knownConditions} onChange={(event) => setPatientForm({ ...patientForm, knownConditions: event.target.value })} />
            </label>
            <label className="field field-wide">
              <span>Clinical notes</span>
              <textarea rows={3} value={patientForm.notes} onChange={(event) => setPatientForm({ ...patientForm, notes: event.target.value })} />
            </label>
            <button className="action-button" disabled={isSavingPatient} type="submit">
              {isSavingPatient ? "Creating patient..." : "Create patient"}
            </button>
          </form>

          <div className="panel-subsection">
            <div className="panel-header">
              <h3>Selected patient</h3>
            </div>
            {patientDetail ? (
              <div className="detail-card">
                <strong>{patientDetail.firstName} {patientDetail.lastName}</strong>
                <span>Created {formatDate(patientDetail.createdAt)}</span>
                <p>{patientDetail.notes || "No clinical notes yet."}</p>
              </div>
            ) : (
              <p className="muted">Select or create a patient to start a capture timeline.</p>
            )}
          </div>
        </section>

        <section className="panel stack-panel">
          <div className="panel-header">
            <h2>Capture timeline</h2>
            <span>{activeUser ? activeUser.displayName : "No user"}</span>
          </div>
          <form className="form-grid" onSubmit={handleCreateSession}>
            <label className="field">
              <span>Capture time</span>
              <input type="datetime-local" value={sessionForm.capturedAt} onChange={(event) => setSessionForm({ ...sessionForm, capturedAt: event.target.value })} required />
            </label>
            <label className="field">
              <span>Source</span>
              <select value={sessionForm.sourceType} onChange={(event) => setSessionForm({ ...sessionForm, sourceType: event.target.value })}>
                <option value="SMARTPHONE">Smartphone</option>
                <option value="DSLR">DSLR</option>
                <option value="HARDWARE_RIG">Hardware rig</option>
              </select>
            </label>
            <label className="field">
              <span>Status</span>
              <select value={sessionForm.status} onChange={(event) => setSessionForm({ ...sessionForm, status: event.target.value })}>
                <option value="DRAFT">Draft</option>
                <option value="READY">Ready</option>
                <option value="REVIEWED">Reviewed</option>
              </select>
            </label>
            <label className="field field-wide">
              <span>Session notes</span>
              <textarea rows={3} value={sessionForm.notes} onChange={(event) => setSessionForm({ ...sessionForm, notes: event.target.value })} />
            </label>
            <button className="action-button" disabled={isSavingSession} type="submit">
              {isSavingSession ? "Creating session..." : "Create capture session"}
            </button>
          </form>

          <div className="timeline">
            {(patientDetail?.captureSessions ?? []).map((session) => {
              const isActive = session.id === selectedSessionId;
              return (
                <button
                  key={session.id}
                  type="button"
                  className={`timeline-item ${isActive ? "active" : ""}`}
                  onClick={() => setSelectedSessionId(session.id)}
                >
                  <strong>{formatDateTime(session.capturedAt)}</strong>
                  <span>{session.sourceType} - {session.status}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel stack-panel panel-wide">
          <div className="panel-header">
            <h2>Image ingest</h2>
            <span>{selectedSessionId || "No session selected"}</span>
          </div>

          <form className="upload-form" onSubmit={handleUpload}>
            <label className="field field-file">
              <span>Image file</span>
              <input type="file" accept="image/*" onChange={(event) => setUploadFile(event.target.files?.[0] ?? null)} />
            </label>
            <label className="field">
              <span>Angle label</span>
              <input value={uploadAngleLabel} onChange={(event) => setUploadAngleLabel(event.target.value)} />
            </label>
            <label className="field">
              <span>Body region</span>
              <input value={uploadBodyRegion} onChange={(event) => setUploadBodyRegion(event.target.value)} />
            </label>
            <button className="action-button" disabled={isUploading} type="submit">
              {isUploading ? "Uploading..." : "Upload image"}
            </button>
          </form>

          {sessionDetail ? (
            <div className="image-grid">
              {sessionDetail.imageAssets.length > 0 ? (
                sessionDetail.imageAssets.map((image) => (
                  <article className="image-card" key={image.id}>
                    <img alt={image.originalFilename} src={`http://127.0.0.1:4000${image.publicUrl}`} />
                    <div className="image-meta">
                      <strong>{image.angleLabel || "Unlabeled angle"}</strong>
                      <span>{image.bodyRegion || "Unknown region"}</span>
                      <span>{formatDateTime(image.capturedAt)}</span>
                      <a href={`http://127.0.0.1:4000/api/image-assets/${image.id}/download`} target="_blank" rel="noreferrer">
                        Download original
                      </a>
                    </div>
                  </article>
                ))
              ) : (
                <div className="empty-state">
                  <strong>No images yet</strong>
                  <p>Upload the first capture from a phone, DSLR, or rig to start the longitudinal record.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <strong>No active session</strong>
              <p>Create or select a capture session before uploading images.</p>
            </div>
          )}
        </section>

        <section className="panel stack-panel panel-wide">
          <div className="panel-header">
            <h2>Session comparison</h2>
            <span>Pair two sessions to review region-aligned images</span>
          </div>

          <div className="compare-toolbar">
            <label className="field">
              <span>Current session</span>
              <select value={selectedSessionId} onChange={(event) => setSelectedSessionId(event.target.value)}>
                {(patientDetail?.captureSessions ?? []).map((session) => (
                  <option key={session.id} value={session.id}>
                    {formatDateTime(session.capturedAt)} - {session.sourceType}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Baseline session</span>
              <select value={compareSessionId} onChange={(event) => setCompareSessionId(event.target.value)}>
                <option value="">Select baseline</option>
                {(patientDetail?.captureSessions ?? [])
                  .filter((session) => session.id !== selectedSessionId)
                  .map((session) => (
                    <option key={session.id} value={session.id}>
                      {formatDateTime(session.capturedAt)} - {session.sourceType}
                    </option>
                  ))}
              </select>
            </label>
          </div>

          {sessionDetail && compareSessionDetail ? (
            <>
              <div className="review-summary-card">
                <label className="field field-wide">
                  <span>Clinician review summary</span>
                  <textarea
                    rows={4}
                    value={reviewSummary}
                    onChange={(event) => setReviewSummary(event.target.value)}
                    placeholder="Summarize whether changes appear stable, worth monitoring, or need escalation."
                  />
                </label>
                <button className="action-button" type="button" disabled={isSavingReview} onClick={handleSaveReview}>
                  {isSavingReview ? "Saving review..." : "Save review notes"}
                </button>
              </div>

              {comparisonRows.length > 0 ? (
                <div className="comparison-grid">
                  {comparisonRows.map((row) => (
                    <ComparisonReviewCard
                      key={row.key}
                      row={row}
                      currentCapturedAt={sessionDetail.capturedAt}
                      baselineCapturedAt={compareSessionDetail.capturedAt}
                      annotation={comparisonAnnotations[row.key]}
                      onAnnotationChange={(nextAnnotation) =>
                        setComparisonAnnotations((current) => ({
                          ...current,
                          [row.key]: nextAnnotation
                        }))
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <strong>No comparable images yet</strong>
                  <p>Upload images with angle labels and body regions in both sessions to line them up here.</p>
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <strong>Comparison needs two sessions</strong>
              <p>Select a current session and a baseline session for the same patient.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function ComparisonReviewCard({
  row,
  currentCapturedAt,
  baselineCapturedAt,
  annotation,
  onAnnotationChange
}: {
  row: {
    key: string;
    current: CaptureSessionDetail["imageAssets"][number] | null;
    baseline: CaptureSessionDetail["imageAssets"][number] | null;
  };
  currentCapturedAt: string;
  baselineCapturedAt: string;
  annotation?: ComparisonAnnotation;
  onAnnotationChange: (annotation: ComparisonAnnotation) => void;
}) {
  const [viewerMode, setViewerMode] = useState<"side-by-side" | "overlay" | "blink">("side-by-side");
  const [overlayOpacity, setOverlayOpacity] = useState(55);
  const [blinkVisible, setBlinkVisible] = useState(true);

  useEffect(() => {
    if (viewerMode !== "blink" || !row.current || !row.baseline) {
      return;
    }

    const interval = window.setInterval(() => {
      setBlinkVisible((current) => !current);
    }, 700);

    return () => window.clearInterval(interval);
  }, [viewerMode, row.baseline, row.current]);

  return (
    <article className="comparison-card">
      <div className="comparison-heading">
        <strong>{row.key}</strong>
        <span>
          {row.baseline ? "Baseline available" : "Missing baseline"} - {row.current ? "Current available" : "Missing current"}
        </span>
      </div>
      <div className="viewer-toolbar">
        <div className="viewer-mode-group">
          <button
            type="button"
            className={`viewer-mode-button ${viewerMode === "side-by-side" ? "active" : ""}`}
            onClick={() => setViewerMode("side-by-side")}
          >
            Side by side
          </button>
          <button
            type="button"
            className={`viewer-mode-button ${viewerMode === "overlay" ? "active" : ""}`}
            onClick={() => setViewerMode("overlay")}
            disabled={!row.current || !row.baseline}
          >
            Overlay
          </button>
          <button
            type="button"
            className={`viewer-mode-button ${viewerMode === "blink" ? "active" : ""}`}
            onClick={() => setViewerMode("blink")}
            disabled={!row.current || !row.baseline}
          >
            Blink
          </button>
        </div>
        {viewerMode === "overlay" && row.current && row.baseline ? (
          <label className="viewer-slider">
            <span>Current opacity {overlayOpacity}%</span>
            <input
              type="range"
              min="0"
              max="100"
              value={overlayOpacity}
              onChange={(event) => setOverlayOpacity(Number(event.target.value))}
            />
          </label>
        ) : null}
      </div>

      {viewerMode === "side-by-side" || !row.current || !row.baseline ? (
        <div className="comparison-columns">
          <ComparisonImageColumn
            title={`Baseline - ${formatDateTime(baselineCapturedAt)}`}
            image={row.baseline}
          />
          <ComparisonImageColumn
            title={`Current - ${formatDateTime(currentCapturedAt)}`}
            image={row.current}
          />
        </div>
      ) : (
        <ComparisonBlendViewer
          baseline={row.baseline}
          current={row.current}
          mode={viewerMode}
          overlayOpacity={overlayOpacity}
          blinkVisible={blinkVisible}
          baselineCapturedAt={baselineCapturedAt}
          currentCapturedAt={currentCapturedAt}
        />
      )}

      <div className="annotation-grid">
        <label className="field">
          <span>Review severity</span>
          <select
            value={annotation?.severity ?? "none"}
            onChange={(event) =>
              onAnnotationChange({
                key: row.key,
                severity: event.target.value as ComparisonAnnotation["severity"],
                note: annotation?.note ?? ""
              })
            }
          >
            <option value="none">No concern yet</option>
            <option value="watch">Watch</option>
            <option value="high">High priority</option>
          </select>
        </label>
        <label className="field field-wide">
          <span>Clinician note</span>
          <textarea
            rows={3}
            value={annotation?.note ?? ""}
            onChange={(event) =>
              onAnnotationChange({
                key: row.key,
                severity: annotation?.severity ?? "none",
                note: event.target.value
              })
            }
            placeholder="Describe what changed or why this region should be monitored."
          />
        </label>
      </div>
    </article>
  );
}

function ComparisonBlendViewer({
  baseline,
  current,
  mode,
  overlayOpacity,
  blinkVisible,
  baselineCapturedAt,
  currentCapturedAt
}: {
  baseline: CaptureSessionDetail["imageAssets"][number];
  current: CaptureSessionDetail["imageAssets"][number];
  mode: "overlay" | "blink";
  overlayOpacity: number;
  blinkVisible: boolean;
  baselineCapturedAt: string;
  currentCapturedAt: string;
}) {
  return (
    <div className="blend-viewer">
      <div className="compare-image-title">
        {mode === "overlay" ? "Overlay review" : "Blink review"} - {formatDateTime(baselineCapturedAt)} vs {formatDateTime(currentCapturedAt)}
      </div>
      <div className="blend-stage">
        <img
          alt={baseline.originalFilename}
          className="blend-base-image"
          src={`http://127.0.0.1:4000${baseline.publicUrl}`}
        />
        <img
          alt={current.originalFilename}
          className={`blend-top-image ${mode === "blink" && !blinkVisible ? "hidden" : ""}`}
          src={`http://127.0.0.1:4000${current.publicUrl}`}
          style={mode === "overlay" ? { opacity: overlayOpacity / 100 } : undefined}
        />
      </div>
      <div className="blend-legend">
        <span>Baseline: {baseline.angleLabel || "unlabeled"} / {baseline.bodyRegion || "unknown"}</span>
        <span>Current: {current.angleLabel || "unlabeled"} / {current.bodyRegion || "unknown"}</span>
      </div>
      <div className="blend-downloads">
        <a href={`http://127.0.0.1:4000/api/image-assets/${baseline.id}/download`} target="_blank" rel="noreferrer">
          Download baseline
        </a>
        <a href={`http://127.0.0.1:4000/api/image-assets/${current.id}/download`} target="_blank" rel="noreferrer">
          Download current
        </a>
      </div>
    </div>
  );
}

function ComparisonImageColumn({
  title,
  image
}: {
  title: string;
  image: CaptureSessionDetail["imageAssets"][number] | null;
}) {
  return (
    <div className="compare-image-column">
      <div className="compare-image-title">{title}</div>
      {image ? (
        <>
          <img alt={image.originalFilename} src={`http://127.0.0.1:4000${image.publicUrl}`} />
          <div className="compare-image-meta">
            <span>{image.bodyRegion || "Unknown region"}</span>
            <span>{image.angleLabel || "Unlabeled angle"}</span>
            <a href={`http://127.0.0.1:4000/api/image-assets/${image.id}/download`} target="_blank" rel="noreferrer">
              Download original
            </a>
          </div>
        </>
      ) : (
        <div className="compare-empty">No matching image in this session.</div>
      )}
    </div>
  );
}

function buildComparisonKey(image: CaptureSessionDetail["imageAssets"][number]) {
  const angle = image.angleLabel?.trim().toLowerCase() || "unlabeled-angle";
  const region = image.bodyRegion?.trim().toLowerCase() || "unknown-region";
  return `${angle} / ${region}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}
