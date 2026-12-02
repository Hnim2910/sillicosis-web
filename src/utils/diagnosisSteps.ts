/**
 * Steps of a screening as the server reports them (GET /api/predictions/progress/{requestId}). The server says which
 * step is running, not how far inside it: the percentage below only moves smoothly within the current step and never
 * reaches the next one by itself, so a step is never shown ahead of the server.
 */
export type Stage = "received" | "check" | "ocr" | "features" | "scoring";

export interface DiagnosisStep {
  /** The server's name of the step. */
  stage: Stage;
  label: string;
  /** Typical duration (ms): the pace of the percentage while the step runs. */
  ms: number;
}

const RECEIVED: DiagnosisStep = { stage: "received", label: "Kiểm tra và gửi dữ liệu", ms: 1200 };
const WITH_IMAGE: DiagnosisStep[] = [
  RECEIVED,
  { stage: "check", label: "Nhận diện ảnh X-quang", ms: 3500 },
  { stage: "ocr", label: "Xử lý ảnh X-quang", ms: 6000 },
  { stage: "features", label: "Phân tích đặc trưng ảnh X-quang", ms: 3000 },
  { stage: "scoring", label: "Tổng hợp kết quả chẩn đoán", ms: 1500 },
];
const CLINICAL_ONLY: DiagnosisStep[] = [
  RECEIVED,
  { stage: "scoring", label: "Phân tích thông tin lâm sàng", ms: 800 },
];

export function diagnosisSteps(withImage: boolean): DiagnosisStep[] {
  return withImage ? WITH_IMAGE : CLINICAL_ONLY;
}

/** Index of the step the server is in; steps it skipped (e.g. no text found) are passed over. Unknown or not yet
 *  reported → null. */
export function stepIndex(steps: DiagnosisStep[], stage: string | null | undefined): number | null {
  const index = steps.findIndex((step) => step.stage === stage);
  return index < 0 ? null : index;
}

/** Share of the current step shown after `elapsed` ms: slows down towards 95% and never reaches 100%. */
export function stepPercent(step: DiagnosisStep, elapsed: number): number {
  return 95 * (1 - Math.exp(-Math.max(elapsed, 0) / step.ms));
}
