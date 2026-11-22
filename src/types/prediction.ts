export type PredictionStatus = "SUCCESS" | "FAILED";

/** Clinical input of the PG model: column → number or unaccented code / free text. `tinh` is required. */
export type LamSang = Record<string, string | number>;

export interface PredictionImage {
  contentType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

/** One screening ("lượt chẩn đoán"): what was sent and the model's result. Never edited after it is created;
 *  only a FAILED one can be retried, which overwrites its result. */
export interface Prediction {
  id: string;
  /** The person screened; enough for admin lists. */
  user: { id: string; code: string | null; fullName: string } | null;
  examDate: string;
  /** Includes gender and birth year copied from the profile when the screening was made. */
  lamSang: LamSang;
  /** Null when no X-ray was sent; the picture itself is at /api/predictions/{id}/image. */
  image: PredictionImage | null;
  status: PredictionStatus;
  errorCode: string | null;
  /** PG result; all null when FAILED. Calibrated probability of ketqua = 1 (0–1). There is no threshold and no
   *  positive/negative conclusion: the PG threshold is not approved yet. */
  xacSuat: number | null;
  /** Probability from each fold model; their spread shows how much the result varies. */
  xacSuatTheoFold: number[] | null;
  coAnh: boolean | null;
  /** Attention over the 6 lung zones RU RM RL LU LM LL (sums to 1). Reference only, not a lesion map; null
   *  without an image. */
  chuYVung: Record<string, number> | null;
  /** Model warnings in Vietnamese, to show as is; may be empty. */
  canhBao: string[] | null;
  modelName: string | null;
  modelVersion: string | null;
  createdAt: string;
  updatedAt: string;
  experimental: boolean;
  disclaimer: string;
}

/** What the web form sends in one request. */
export interface PredictionInput {
  examDate: string;
  lamSang: LamSang;
  image: File | null;
}

/** Outcome as shown in lists and the dashboard. Only whether the model answered: PG gives no conclusion. */
export type PredictionOutcome = "SUCCESS" | "FAILED";
