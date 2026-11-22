import type { Prediction } from "@/types/prediction";
import { PREDICTION_ERRORS } from "@/constants/app";
import { CLINICAL_FIELDS } from "@/constants/clinicalFields";
import type { ClinicalField } from "@/constants/clinicalFields";

const numberFormat = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
  useGrouping: false,
});

/** 0.403 → "40,3%". */
export function formatPercent(value: number) {
  return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(value * 100)}%`;
}

/** Whole percent for the main number: 0.163 → "16%", below 1% → "<1%". */
export function formatChance(value: number) {
  const percent = value * 100;
  return percent < 1 ? "<1%" : `${Math.round(percent)}%`;
}

/** Headline percentage of a successful screening, with or without an X-ray (PG gives one number for both). */
export function mainChance(prediction: Prediction): number | null {
  if (prediction.status !== "SUCCESS") return null;
  return prediction.xacSuat;
}

/** "In 10 people with the same information, about N had a positive screening": N = round(chance × 10). */
export function chanceInTen(value: number) {
  const n = Math.round(value * 10);
  return n <= 0 ? "chưa đến 1 người" : n >= 10 ? "gần như cả 10 người" : `khoảng ${n} người`;
}

const NO_IMAGE_DATA = /^Dữ liệu học gần như không có ca có phim ở (.+?);/;

/** The backend warnings, reworded where they speak about training data. */
export function resultWarnings(prediction: Prediction): string[] {
  return (prediction.canhBao ?? [])
    .filter((text) => text.trim())
    .map((text) => {
      const place = NO_IMAGE_DATA.exec(text)?.[1];
      return place
        ? `Dữ liệu khám ở ${place} gần như không có phim X-quang; kết quả kèm ảnh kém tin cậy.`
        : text;
    });
}

/** "Phim X-quang" column and filter of the history table. */
export const FILM_LABELS = { co: "Có phim", khong: "Không phim" } as const;
export type FilmFilter = keyof typeof FILM_LABELS;

export function filmKey(prediction: Prediction): FilmFilter {
  return prediction.image ? "co" : "khong";
}

/** Short result for tables: the percentage, or "Lỗi" for a failed screening. */
export function shortResult(prediction: Prediction) {
  const chance = mainChance(prediction);
  return chance === null ? "Lỗi" : formatChance(chance);
}

export function predictionErrorText(prediction: Prediction) {
  return (
    PREDICTION_ERRORS[prediction.errorCode || ""] ||
    "Không thể phân tích lúc này. Vui lòng thử lại sau."
  );
}

/** Display text of one clinical value: the option's label, a Vietnamese number, plus the unit. */
export function formatClinicalValue(field: ClinicalField, value: string | number): string {
  const shown =
    field.kind === "muc"
      ? (field.options?.find((option) => option.code === String(value))?.label ?? String(value))
      : field.kind === "so" && typeof value === "number"
        ? numberFormat.format(value)
        : String(value);
  return field.unit ? `${shown} ${field.unit}` : shown;
}

/** Label → value for every clinical value sent with the screening, in form order. */
export function clinicalRows(prediction: Prediction): [string, string][] {
  const values = prediction.lamSang ?? {};
  const rows: [string, string][] = [];
  for (const field of CLINICAL_FIELDS) {
    const value = values[field.key];
    if (value === undefined || value === null || value === "") continue;
    rows.push([field.label, formatClinicalValue(field, value)]);
  }
  return rows;
}

// ---------- comment and advice ----------

const SYMPTOMS: [string, string][] = [
  ["ho", "ho"],
  ["khacdom", "khạc đờm"],
  ["khotho", "khó thở"],
  ["daunguc", "đau ngực"],
  ["khokhe", "khò khè"],
  ["sutcan", "sụt cân"],
  ["metmoi", "mệt mỏi"],
];

function number(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

/** What the person reported that matters for dust-related lung disease; facts only, no interpretation. */
export function recordedFactors(prediction: Prediction) {
  const values = prediction.lamSang ?? {};
  const symptoms = SYMPTOMS.filter(([key]) => values[key] === "Co").map(([, label]) => label);
  const years = number(values.tuoinghe);
  return {
    symptoms,
    smoking: values.hutthuoc === "Co hut thuoc",
    yearsInJob: years !== null && years > 0 ? years : null,
  };
}

function joinVi(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} và ${items[items.length - 1]}`;
}

/** "Tuổi nghề 12 năm · ho, khó thở · đang hút thuốc"; null when nothing relevant was recorded. */
export function recordedFactsLine(prediction: Prediction): string | null {
  const { symptoms, smoking, yearsInJob } = recordedFactors(prediction);
  const parts: string[] = [];
  if (yearsInJob !== null) parts.push(`Tuổi nghề ${numberFormat.format(yearsInJob)} năm`);
  if (symptoms.length) parts.push(symptoms.join(", "));
  if (smoking) parts.push("đang hút thuốc");
  return parts.length ? parts.join(" · ") : null;
}

const visitKey = (prediction: Prediction) =>
  `${prediction.examDate ?? ""}|${prediction.createdAt ?? ""}`;

/** The successful screening of the same person right before `current` (by exam date, then creation time). */
export function previousSuccess(list: Prediction[], current: Prediction): Prediction | null {
  const key = visitKey(current);
  let best: Prediction | null = null;
  for (const item of list) {
    if (item.id === current.id || item.status !== "SUCCESS" || item.xacSuat === null) continue;
    if (current.user?.id && item.user?.id && item.user.id !== current.user.id) continue;
    if (visitKey(item) >= key) continue;
    if (!best || visitKey(item) > visitKey(best)) best = item;
  }
  return best;
}

/** Difference in whole percentage points between two shown percentages (both rounded first). */
export function pointsBetween(current: number, previous: number) {
  return Math.round(current * 100) - Math.round(previous * 100);
}

/** "Tăng 5 điểm %", "Giảm 3 điểm %" or "Không đổi". */
export function changeLabel(points: number) {
  return points > 0 ? `Tăng ${points} điểm %` : points < 0 ? `Giảm ${-points} điểm %` : "Không đổi";
}

export interface ResultInsight {
  /** One or two sentences on what the result means for this screening. */
  comment: string;
  /** Concrete next steps, most important first. */
  advice: string[];
}

/**
 * Comment and advice for a successful screening, worded from what was actually sent: whether there was an X-ray and
 * the symptoms / smoking / years in the job recorded. There is no threshold: no "at risk" wording.
 */
export function resultInsight(prediction: Prediction): ResultInsight | null {
  if (prediction.status !== "SUCCESS") return null;
  const withImage = !!prediction.coAnh;
  const chance = formatChance(prediction.xacSuat ?? 0);
  const { symptoms, smoking } = recordedFactors(prediction);

  const comment = withImage
    ? `Khả năng mắc bụi phổi silic ước tính từ phim X-quang và thông tin lâm sàng là ${chance}.`
    : `Khả năng mắc bụi phổi silic ước tính là ${chance}. Kết quả này chỉ dựa trên thông tin lâm sàng nên chưa phản ánh tình trạng phim phổi.`;

  const advice = [
    withImage
      ? "Mang kết quả này và phim X-quang khi khám chuyên khoa hô hấp hoặc bệnh nghề nghiệp để bác sĩ đọc phim."
      : "Khi có điều kiện, chụp X-quang ngực thẳng và thực hiện chẩn đoán mới có kèm phim.",
  ];
  if (symptoms.length)
    advice.push(
      `Bạn có ghi nhận ${joinVi(symptoms)}: nên khám hô hấp để tìm nguyên nhân, không cần chờ tới lịch khám định kỳ.`,
    );
  advice.push(
    "Khám sức khỏe nghề nghiệp định kỳ (thường 6–12 tháng/lần với người làm việc trong môi trường bụi), có chụp X-quang ngực.",
    "Trong môi trường có bụi: đeo khẩu trang lọc bụi đạt chuẩn N95/P2 vừa khít mặt suốt ca làm việc; ưu tiên cắt, mài ướt và hút bụi tại chỗ.",
  );
  if (smoking)
    advice.push(
      "Ngừng hút thuốc lá: thuốc lá cộng thêm bụi silic làm phổi tổn thương nặng và nhanh hơn.",
    );
  advice.push(
    "Đi khám ngay nếu khó thở tăng nhanh, ho ra máu, sốt hoặc sụt cân kéo dài không rõ lý do.",
  );
  return { comment, advice };
}

/**
 * Short version for the dashboard card: one or two sentences and two concrete actions. The full comment and advice
 * stay on the result page. No threshold, no "at risk" wording.
 */
export function resultBrief(prediction: Prediction): ResultInsight | null {
  if (prediction.status !== "SUCCESS") return null;
  const withImage = !!prediction.coAnh;
  const chance = formatChance(prediction.xacSuat ?? 0);
  const { symptoms, smoking } = recordedFactors(prediction);
  const protect = smoking
    ? "Ngừng hút thuốc lá và đeo khẩu trang lọc bụi N95/P2 suốt ca làm việc."
    : "Đeo khẩu trang lọc bụi N95/P2 vừa khít mặt suốt ca làm việc có bụi.";
  const symptomCheck = symptoms.length
    ? `Khám hô hấp sớm vì đang có ${joinVi(symptoms.slice(0, 2))}, không chờ lịch định kỳ.`
    : null;
  return withImage
    ? {
        comment: `Khả năng mắc bụi phổi silic ước tính từ phim X-quang và thông tin lâm sàng là ${chance}.`,
        advice: [
          symptomCheck ??
            "Mang kết quả và phim X-quang khi khám chuyên khoa hô hấp hoặc bệnh nghề nghiệp.",
          protect,
        ],
      }
    : {
        comment: `Khả năng mắc bụi phổi silic ước tính là ${chance}, chỉ dựa trên thông tin lâm sàng nên chưa phản ánh tình trạng phim phổi.`,
        advice: [
          symptomCheck ?? "Bổ sung phim X-quang ngực thẳng ở lần khám tới để kết quả đầy đủ hơn.",
          protect,
        ],
      };
}
