export type PredictionStatus = "SUCCESS" | "FAILED";

/** Clinical input of the PG-noctx model: column → number or unaccented code / free text. No province (`tinh`). */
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
  /** PG result; all null when FAILED. Calibrated probability of ketqua = 1 (0–1). */
  xacSuat: number | null;
  /** Screening threshold of the group the screening falls in: with an X-ray 0.1627, clinical only 0.0631. */
  nguong: number | null;
  /** true = "Có nguy cơ" (xacSuat >= nguong), false = "Nguy cơ thấp". */
  baoNguyCo: boolean | null;
  /** With an X-ray only: score of the same model run without the image, against `nguongLamSang` (clinical threshold).
   *  Null for clinical-only screenings and for X-ray screenings made before the field existed. */
  xacSuatLamSang?: number | null;
  nguongLamSang?: number | null;
  /** With an X-ray only, EXPERIMENTAL: score of the same model run on the image with no clinical information. The
   *  model never learned this kind of input; no threshold, not validated. */
  xacSuatAnh?: number | null;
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

/** Outcome as shown in lists and the dashboard. */
export type PredictionOutcome = "Co" | "Khong" | "FAILED";
