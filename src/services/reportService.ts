import type { Prediction } from "@/types/prediction";
import { CHANCE_LABEL, RESULT_DISCLAIMER } from "@/constants/app";
import { formatDate } from "@/utils/format";
import {
  chanceInTen,
  changeLabel,
  clinicalRows,
  formatChance,
  pointsBetween,
  recordedFactsLine,
  resultInsight,
  resultWarnings,
} from "@/utils/predictionDisplay";
import { loadImage } from "@/services/imageService";
import { wrapText } from "@/utils/wrapText";

export const reportService = {
  /** `imageUrl`: object URL of the screening's X-ray (see useImageUrl), null for a clinical-only screening.
   *  `previous`: the patient's earlier successful screening, for "So với lần trước".
   *  Only for a successful prediction. */
  async download(
    prediction: Prediction,
    imageUrl: string | null,
    previous: Prediction | null = null,
  ) {
    if (prediction.status !== "SUCCESS") throw new Error("Lượt chẩn đoán chưa có kết quả.");
    const { jsPDF } = await import("jspdf");
    await document.fonts.ready;
    const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    const canvas = document.createElement("canvas");
    canvas.width = 1240;
    canvas.height = 1754;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Trình duyệt không hỗ trợ tạo báo cáo.");
    let y = 90;
    let page = 1;
    function startPage() {
      ctx!.fillStyle = "white";
      ctx!.fillRect(0, 0, 1240, 1754);
      ctx!.fillStyle = "#087f77";
      ctx!.fillRect(65, 58, 1110, 5);
      y = 110;
    }
    function savePage() {
      ctx!.font = "18px Arial";
      ctx!.fillStyle = "#85949d";
      ctx!.fillText(`SilicoCare · Trang ${page}`, 70, 1708);
      if (page > 1) pdf.addPage();
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, 210, 297);
      page += 1;
    }
    // Rasterizing each page preserves Vietnamese glyphs without a remote font.
    function line(text: string, size = 23, bold = false) {
      ctx!.font = `${bold ? "bold " : ""}${size}px Arial`;
      const lines = wrapText(text, (value) => ctx!.measureText(value).width, 1090);
      for (const textLine of lines) {
        if (y > 1620) {
          savePage();
          startPage();
          ctx!.font = `${bold ? "bold " : ""}${size}px Arial`;
        }
        ctx!.fillStyle = "#243e4b";
        ctx!.fillText(textLine, 72, y);
        y += size * 1.6;
      }
    }
    function heading(text: string) {
      y += 18;
      line(text, 25, true);
    }

    const value = prediction.xacSuat ?? 0;
    const chance = formatChance(value);
    const withImage = !!prediction.coAnh;
    const warnings = resultWarnings(prediction);
    const facts = recordedFactsLine(prediction);
    const insight = resultInsight(prediction);

    startPage();
    line("SILICOCARE", 23, true);
    y += 15;
    line("BÁO CÁO SÀNG LỌC BỤI PHỔI SILIC", 34, true);
    y += 10;
    if (prediction.user)
      line(
        `Bệnh nhân: ${prediction.user.fullName}${prediction.user.code ? ` · ${prediction.user.code}` : ""}`,
      );
    y += 15;
    line(`Khả năng mắc bụi phổi silic: ${chance}`, 30, true);
    line(
      withImage
        ? "Ước tính từ phim X-quang và thông tin lâm sàng của bạn"
        : "Ước tính chỉ từ thông tin lâm sàng: nên bổ sung phim X-quang",
      21,
    );
    if (warnings.length) {
      y += 10;
      line("Lưu ý về ảnh", 21, true);
      for (const text of warnings) line(`• ${text}`, 21);
    }
    y += 10;
    line(RESULT_DISCLAIMER, 21, true);

    heading("Chi tiết kết quả");
    line(`Ngày khám: ${formatDate(prediction.examDate)}`, 21);
    line(`${CHANCE_LABEL}: ${chance}`, 21);
    if (previous)
      line(
        `So với lần trước: ${changeLabel(pointsBetween(value, previous.xacSuat ?? 0))} (lần trước ${formatChance(previous.xacSuat ?? 0)}, ngày ${formatDate(previous.examDate)})`,
        21,
      );
    line(
      `Dữ liệu đã dùng: ${withImage ? "Phim X-quang + lâm sàng" : "Chỉ lâm sàng (chưa có phim)"}`,
      21,
    );
    if (facts) line(`Yếu tố ghi nhận: ${facts}`, 21);

    heading("Cách hiểu kết quả");
    line(
      `• ${CHANCE_LABEL}: ước tính từ dữ liệu khám sàng lọc bụi phổi silic ở 5 tỉnh. Con số ${chance} nghĩa là: trong 10 người có thông tin giống bạn, ${chanceInTen(value)} có kết quả khám dương tính.`,
      21,
    );
    line(
      "• Không xếp loại “có nguy cơ” hay “nguy cơ thấp”: hệ thống chỉ đưa ra con số ước tính, không tự kết luận. Hãy mang con số này khi trao đổi với bác sĩ.",
      21,
    );

    if (insight) {
      heading("Nhận xét");
      line(insight.comment, 21);
      heading("Lời khuyên");
      for (const advice of insight.advice) line(`• ${advice}`, 21);
    }

    if (imageUrl) {
      heading("Phim X-quang");
      const image = await loadImage(imageUrl);
      const ratio = Math.min(460 / image.naturalWidth, 440 / image.naturalHeight);
      const width = image.naturalWidth * ratio,
        height = image.naturalHeight * ratio;
      if (y + height > 1620) {
        savePage();
        startPage();
      }
      ctx.drawImage(image, 72, y, width, height);
      y += height + 35;
    }

    const rows = clinicalRows(prediction);
    heading("Thông tin lâm sàng");
    if (!rows.length) line("Không nhập thông tin lâm sàng.", 21);
    for (const [label, text] of rows) line(`${label}: ${text}`, 21);
    savePage();
    pdf.save(`SilicoCare-${prediction.user?.code || "ket-qua"}-${prediction.examDate}.pdf`);
  },
};
