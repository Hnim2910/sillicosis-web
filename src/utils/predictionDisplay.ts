import type { Prediction } from "@/types/prediction";
import { predictionOutcome } from "@/services/predictionService";
import {
  CHANCE_LABEL,
  CLINICAL_CHANCE_LABEL,
  OUTCOME_LABELS,
  PREDICTION_ERRORS,
} from "@/constants/app";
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

/** Headline percentage (PG score) of a successful screening, with or without an X-ray. */
export function mainChance(prediction: Prediction): number | null {
  if (prediction.status !== "SUCCESS") return null;
  return prediction.xacSuat;
}

/** Name of the score: from the X-ray and the clinical information, or from the clinical information only. */
export function chanceLabel(prediction: Prediction) {
  return prediction.coAnh ? CHANCE_LABEL : CLINICAL_CHANCE_LABEL;
}

/** Model warnings to show as they are (empty lines dropped). */
export function resultWarnings(prediction: Prediction): string[] {
  return (prediction.canhBao ?? []).filter((text) => text.trim());
}

/** "Phim X-quang" column and filter of the history table. */
export const FILM_LABELS = { co: "Có phim", khong: "Không phim" } as const;
export type FilmFilter = keyof typeof FILM_LABELS;

export function filmKey(prediction: Prediction): FilmFilter {
  return prediction.image ? "co" : "khong";
}

/** Short result for tables: the label, plus the percentage with an X-ray. */
export function shortResult(prediction: Prediction) {
  const label = OUTCOME_LABELS[predictionOutcome(prediction)];
  const chance = mainChance(prediction);
  return chance === null ? label : `${label} · ${formatChance(chance)}`;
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

export interface ResultInsight {
  /** One or two sentences on what the result means for this screening. */
  comment: string;
  /** Concrete next steps, most important first. */
  advice: string[];
}

/**
 * Comment and advice for a successful screening, worded from what was actually sent: whether there was an X-ray,
 * where the score sits against the model's own threshold, and the symptoms / smoking / years in the job recorded.
 */
export function resultInsight(prediction: Prediction): ResultInsight | null {
  if (prediction.status !== "SUCCESS") return null;
  const atRisk = !!prediction.baoNguyCo;
  const withImage = !!prediction.coAnh;
  const { symptoms, smoking, yearsInJob } = recordedFactors(prediction);

  const facts: string[] = [];
  if (yearsInJob !== null) facts.push(`tuổi nghề ${numberFormat.format(yearsInJob)} năm`);
  if (symptoms.length) facts.push(`có ${joinVi(symptoms)}`);
  if (smoking) facts.push("đang hút thuốc");
  const factText = facts.length ? ` Thông tin ghi nhận: ${joinVi(facts)}.` : "";

  let comment: string;
  if (withImage) {
    const score = formatChance(prediction.xacSuat ?? 0);
    const threshold = formatChance(prediction.nguong ?? 0);
    comment = atRisk
      ? `Điểm nguy cơ từ phim X-quang và thông tin lâm sàng là ${score}, cao hơn ngưỡng sàng lọc ${threshold}. Phim có đặc điểm mà mô hình thường gặp ở người mắc bụi phổi silic; cần bác sĩ chuyên khoa đọc phim để xác nhận.${factText}`
      : `Điểm nguy cơ từ phim X-quang và thông tin lâm sàng là ${score}, thấp hơn ngưỡng sàng lọc ${threshold}. Mô hình chưa thấy đặc điểm gợi ý bụi phổi silic trên phim ở lần khám này.${factText}`;
  } else {
    const score = formatChance(prediction.xacSuat ?? 0);
    const threshold = formatChance(prediction.nguong ?? 0);
    comment = atRisk
      ? `Điểm nguy cơ từ thông tin lâm sàng là ${score}, cao hơn ngưỡng sàng lọc ${threshold} của lượt chưa có phim: bạn thuộc nhóm cần chụp phim X-quang để kiểm tra bụi phổi silic. Kết quả chưa dựa trên phim nên chưa đủ để kết luận có tổn thương phổi.${factText}`
      : `Điểm nguy cơ từ thông tin lâm sàng là ${score}, thấp hơn ngưỡng sàng lọc ${threshold} của lượt chưa có phim: chưa gợi ý cần chụp phim ngay. Kết quả chưa dựa trên phim X-quang nên không loại trừ được tổn thương phổi giai đoạn sớm.${factText}`;
  }

  const advice: string[] = [];
  if (atRisk && withImage)
    advice.push(
      "Đặt lịch khám chuyên khoa hô hấp hoặc bệnh nghề nghiệp trong 2–4 tuần tới, mang theo phim X-quang và kết quả này.",
      "Đề nghị bác sĩ đọc phim theo tiêu chuẩn ILO và đo chức năng hô hấp (hô hấp ký) để đánh giá mức độ.",
    );
  else if (atRisk)
    advice.push(
      "Chụp X-quang ngực thẳng tại cơ sở y tế trong 2–4 tuần tới, rồi thực hiện chẩn đoán mới có kèm phim để có kết quả đầy đủ.",
      "Mang kết quả này khi khám chuyên khoa hô hấp hoặc bệnh nghề nghiệp để bác sĩ chỉ định thêm xét nghiệm nếu cần.",
    );
  else if (withImage)
    advice.push(
      "Tiếp tục khám sức khỏe nghề nghiệp định kỳ (thường 6–12 tháng một lần với người làm việc trong môi trường bụi), có chụp X-quang ngực.",
    );
  else
    advice.push(
      "Khi có điều kiện, chụp X-quang ngực thẳng và thực hiện chẩn đoán mới có kèm phim để kết quả chính xác hơn.",
      "Tiếp tục khám sức khỏe nghề nghiệp định kỳ theo lịch của nơi làm việc.",
    );
  if (!atRisk && symptoms.length)
    advice.push(
      `Bạn có ghi nhận ${joinVi(symptoms)}: nên khám hô hấp để tìm nguyên nhân, không cần chờ tới lịch khám định kỳ.`,
    );
  advice.push(
    "Trong môi trường có bụi: đeo khẩu trang lọc bụi đạt chuẩn N95/P2 vừa khít mặt suốt ca làm việc; ưu tiên cắt, mài ướt và hút bụi tại chỗ.",
  );
  if (smoking)
    advice.push(
      "Ngừng hút thuốc lá: thuốc lá cộng thêm bụi silic làm phổi tổn thương nặng và nhanh hơn.",
    );
  advice.push(
    atRisk
      ? "Đi khám ngay nếu khó thở tăng nhanh, ho ra máu, sốt hoặc sụt cân kéo dài không rõ lý do."
      : "Đi khám sớm nếu ho kéo dài trên 3 tuần, khó thở khi gắng sức hoặc đau ngực.",
  );
  return { comment, advice };
}

/**
 * Short version for the dashboard card, sized so the card always fits the first screen: two sentences and two
 * concrete actions (about 230 + 2 × 110 characters at most). The full comment and advice stay on the result page.
 */
export function resultBrief(prediction: Prediction): ResultInsight | null {
  if (prediction.status !== "SUCCESS") return null;
  const atRisk = !!prediction.baoNguyCo;
  const withImage = !!prediction.coAnh;
  const { symptoms, smoking } = recordedFactors(prediction);
  const protect = smoking
    ? "Ngừng hút thuốc lá và đeo khẩu trang lọc bụi N95/P2 suốt ca làm việc."
    : "Đeo khẩu trang lọc bụi N95/P2 vừa khít mặt suốt ca làm việc có bụi.";
  const symptomCheck = symptoms.length
    ? `Khám hô hấp sớm vì đang có ${joinVi(symptoms.slice(0, 2))}, không chờ lịch định kỳ.`
    : null;

  if (withImage) {
    const score = formatChance(prediction.xacSuat ?? 0);
    const threshold = formatChance(prediction.nguong ?? 0);
    return atRisk
      ? {
          comment: `Điểm nguy cơ ${score} cao hơn ngưỡng sàng lọc ${threshold}: phim và thông tin lâm sàng có đặc điểm gợi ý bụi phổi silic. Cần bác sĩ chuyên khoa đọc phim và đo chức năng hô hấp để xác nhận.`,
          advice: [
            "Khám chuyên khoa hô hấp hoặc bệnh nghề nghiệp trong 2–4 tuần, mang theo phim và kết quả này.",
            protect,
          ],
        }
      : {
          comment: `Điểm nguy cơ ${score} thấp hơn ngưỡng sàng lọc ${threshold}: chưa ghi nhận đặc điểm gợi ý bụi phổi silic trên phim lần này. Bệnh có thể xuất hiện muộn nên vẫn cần theo dõi định kỳ.`,
          advice: [
            symptomCheck ??
              "Khám sức khỏe nghề nghiệp định kỳ 6–12 tháng/lần, kèm chụp X-quang ngực.",
            protect,
          ],
        };
  }
  const score = formatChance(prediction.xacSuat ?? 0);
  const threshold = formatChance(prediction.nguong ?? 0);
  return atRisk
    ? {
        comment: `Điểm nguy cơ ${score} cao hơn ngưỡng ${threshold} của lượt chưa có phim: nên chụp phim X-quang để kiểm tra bụi phổi silic. Kết quả chưa dựa trên phim nên chưa đủ để kết luận có tổn thương phổi.`,
        advice: [
          "Chụp X-quang ngực thẳng trong 2–4 tuần rồi thực hiện chẩn đoán mới kèm phim.",
          protect,
        ],
      }
    : {
        comment: `Điểm nguy cơ ${score} thấp hơn ngưỡng ${threshold} của lượt chưa có phim: chưa gợi ý cần chụp phim ngay. Kết quả chưa dựa trên phim X-quang nên chưa loại trừ được tổn thương sớm.`,
        advice: [
          symptomCheck ?? "Bổ sung phim X-quang ngực thẳng ở lần khám tới để kết quả đầy đủ hơn.",
          protect,
        ],
      };
}

/** One score of a screening: X-ray (experimental, no threshold), clinical, or combined. */
export interface ScoreTile {
  key: "anh" | "lamsang" | "ghep";
  label: string;
  value: number;
  /** Threshold the score is compared with; null for the experimental X-ray score. */
  threshold: number | null;
}

/**
 * Scores of a successful screening, as in New Way: with an X-ray the X-ray score (experimental: the model run on the
 * image only), the clinical score (the model run without the image) and the combined score that decides the label;
 * clinical only, the clinical score. Scores the backend did not return (screenings made before they existed) are left
 * out.
 */
export function scoreTiles(prediction: Prediction): ScoreTile[] {
  if (prediction.status !== "SUCCESS" || prediction.xacSuat === null) return [];
  if (!prediction.coAnh)
    return [
      {
        key: "lamsang",
        label: "Điểm lâm sàng",
        value: prediction.xacSuat,
        threshold: prediction.nguong,
      },
    ];
  const tiles: ScoreTile[] = [];
  if (prediction.xacSuatAnh != null)
    tiles.push({
      key: "anh",
      label: "Điểm ảnh X-quang",
      value: prediction.xacSuatAnh,
      threshold: null,
    });
  if (prediction.xacSuatLamSang != null)
    tiles.push({
      key: "lamsang",
      label: "Điểm lâm sàng",
      value: prediction.xacSuatLamSang,
      threshold: prediction.nguongLamSang ?? null,
    });
  tiles.push({
    key: "ghep",
    label: "Điểm ghép",
    value: prediction.xacSuat,
    threshold: prediction.nguong,
  });
  return tiles;
}

/** "cao hơn" / "thấp hơn" the threshold. */
export function sideOf(value: number, threshold: number) {
  return value >= threshold ? "cao hơn" : "thấp hơn";
}

export interface ScoreMeaning {
  key: string;
  label: string;
  text: string;
}

/** What the label is based on, shown under it on the result card. */
export function resultBasis(prediction: Prediction) {
  return prediction.coAnh
    ? "Chẩn đoán dựa trên dữ liệu lâm sàng và ảnh X-quang"
    : "Chẩn đoán dựa trên chỉ dữ liệu lâm sàng";
}

/**
 * What each score on the left means, one entry per score in the same order: what it measures, where it comes from,
 * and how to read it (its threshold and why that threshold). Explains, does not repeat the figures already shown.
 */
export function scoreMeanings(prediction: Prediction): ScoreMeaning[] | null {
  if (prediction.status !== "SUCCESS" || prediction.xacSuat === null) return null;
  const threshold = formatChance(prediction.nguong ?? 0);
  if (!prediction.coAnh)
    return [
      {
        key: "lamsang",
        label: "Điểm lâm sàng",
        text: `Được tính từ các thông tin về nghề nghiệp, mức độ tiếp xúc bụi, triệu chứng và chức năng hô hấp mà bạn cung cấp, chưa kết hợp hình ảnh X-quang. Ngưỡng ${threshold} được thiết lập dựa trên dữ liệu khám thực tế nhằm cân bằng giữa khả năng phát hiện nguy cơ và hạn chế cảnh báo nhầm. Điểm số được đối chiếu với ngưỡng này để hỗ trợ đánh giá và định hướng bổ sung các phương pháp kiểm tra cần thiết, không phải là kết luận cuối cùng.`,
      },
      {
        key: "image",
        label: "Phim X-quang",
        text: "Do lượt khám chưa có hình ảnh X-quang, hệ thống chưa thể đánh giá các đặc điểm bất thường tại phổi thông qua hình ảnh; một số tổn thương giai đoạn sớm có thể chưa biểu hiện triệu chứng rõ ràng. X-quang ngực thẳng là phương tiện quan trọng trong đánh giá bụi phổi silic, vì vậy bổ sung hình ảnh ở lần khám sau sẽ cung cấp thêm căn cứ và hoàn thiện kết quả đánh giá.",
      },
    ];
  const meanings: ScoreMeaning[] = [
    {
      key: "ghep",
      label: "Điểm ghép",
      text: `Điểm đánh giá tổng hợp từ hình ảnh X-quang và thông tin lâm sàng. Ngưỡng ${threshold} được thiết lập trên dữ liệu khám thực tế nhằm cân bằng giữa phát hiện người có nguy cơ và hạn chế cảnh báo nhầm ở người khỏe mạnh; điểm hỗ trợ phân loại nguy cơ, định hướng khám chuyên khoa, không thay thế kết luận của bác sĩ.`,
    },
  ];
  if (prediction.xacSuatAnh != null)
    meanings.push({
      key: "anh",
      label: "Điểm ảnh X-quang",
      text: "Phản ánh mức độ tương đồng của ảnh X-quang với đặc trưng hình ảnh bụi phổi silic mà mô hình đã học, khi phân tích riêng sáu vùng phổi, chưa xét lâm sàng. Điểm chỉ mang tính tham khảo về phần đóng góp của ảnh, không có ý nghĩa kết luận như điểm ghép.",
    });
  if (prediction.xacSuatLamSang != null)
    meanings.push({
      key: "lamsang",
      label: "Điểm lâm sàng",
      text: `Được tính từ nghề nghiệp, mức độ tiếp xúc bụi, triệu chứng và chức năng hô hấp bạn cung cấp, chưa kết hợp ảnh X-quang. Ngưỡng ${formatChance(prediction.nguongLamSang ?? 0)} được thiết lập trên dữ liệu khám thực tế nhằm cân bằng giữa phát hiện nguy cơ và hạn chế cảnh báo nhầm.`,
    });
  return meanings;
}
