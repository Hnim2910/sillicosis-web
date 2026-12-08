import type { Prediction, PredictionInput, PredictionOutcome } from "@/types/prediction";
import { apiAllPages, apiBlob, apiRequest } from "@/lib/apiClient";

// Backend shape: silicosis-backend/docs/api-predictions.md. Numbers arrive as JSON numbers.

const path = (id: string) => `/api/predictions/${encodeURIComponent(id)}`;

/** The backend waits PREDICT_TIMEOUT (45 s by default) for the model and then saves the screening as "Bị lỗi"; the
 *  browser waits a little longer for the upload, image check and that answer. Set NEXT_PUBLIC_PREDICTION_TIMEOUT_MS
 *  (bundled at build time) above the backend's limit when the model runs on a slow CPU. */
export const PREDICTION_TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_PREDICTION_TIMEOUT_MS) || 60_000;

/** Label of a screening: the model's own baoNguyCo (score ≥ threshold of the with / without X-ray group). */
export function predictionOutcome(prediction: Prediction): PredictionOutcome {
  if (prediction.status === "FAILED") return "FAILED";
  return prediction.baoNguyCo ? "Co" : "Khong";
}

export const predictionService = {
  /** The signed-in account's screenings, newest first. */
  listMine() {
    return apiAllPages<Prediction>("/api/predictions");
  },
  get(id: string) {
    return apiRequest<Prediction>(path(id));
  },
  /** One multipart request: the data part (JSON lamSang, no `tinh`) and the X-ray if any. The backend runs the
   *  PG model before answering and saves the screening only when the model answers (SUCCESS) or after its 45 s
   *  limit (201, status FAILED, errorCode PREDICT_TIMEOUT). Other model errors answer 4xx/5xx and save nothing.
   *  Invalid lamSang (unknown or derived column, wrong value) answers 400 VALIDATION_FAILED with fieldErrors keyed
   *  `lamSang.<column>`. The browser gives up after PREDICTION_TIMEOUT_MS. */
  create(input: PredictionInput, requestId?: string) {
    const form = new FormData();
    form.append(
      "data",
      new Blob([JSON.stringify({ examDate: input.examDate, lamSang: input.lamSang })], {
        type: "application/json",
      }),
    );
    if (input.image) form.append("file", input.image);
    return apiRequest<Prediction>("/api/predictions", {
      method: "POST",
      body: form,
      timeoutMs: PREDICTION_TIMEOUT_MS,
      // Lets the server report the real step while this request runs (progress below).
      headers: requestId ? { "X-Request-Id": requestId } : undefined,
    });
  },
  /** Real step of the screening sent with this X-Request-Id: received, check, ocr, features or scoring; null when
   *  unknown yet. Only meant for display: callers ignore failures. */
  progress(requestId: string) {
    return apiRequest<{ stage?: string | null }>(
      `/api/predictions/progress/${encodeURIComponent(requestId)}`,
    ).then((body) => body.stage ?? null);
  },
  /** Only for a FAILED screening; the result is written back on the same screening. */
  retry(id: string) {
    return apiRequest<Prediction>(`${path(id)}/retry`, {
      method: "POST",
      timeoutMs: PREDICTION_TIMEOUT_MS,
    });
  },
  remove(id: string) {
    return apiRequest(path(id), { method: "DELETE" });
  },
  /** Object URL of the screening's X-ray (the endpoint needs the Bearer token). Revoke it when done. */
  async imageUrl(id: string) {
    return URL.createObjectURL(await apiBlob(`${path(id)}/image`));
  },
};
