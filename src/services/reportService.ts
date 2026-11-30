import type { jsPDF as JsPdf } from "jspdf";
import type { Prediction } from "@/types/prediction";
import { RESULT_NOTICE } from "@/constants/app";
import { CLINICAL_GROUP_BY_TITLE, VISIT_GROUPS } from "@/constants/clinicalFields";
import type { ClinicalField } from "@/constants/clinicalFields";
import { RESULT_GUIDES } from "@/constants/resultGuide";
import { predictionOutcome } from "@/services/predictionService";
import { loadImage } from "@/services/imageService";
import type { ClinicalDraft } from "@/utils/clinicalForm";
import { formatDate } from "@/utils/format";
import {
  formatChance,
  resultBasis,
  resultWarnings,
  scoreMeanings,
  scoreTiles,
} from "@/utils/predictionDisplay";
import { summaryValue } from "@/components/prediction/ClinicalSummary";
import { fieldLabel } from "@/components/prediction/ClinicalSection";

/*
 * "Phiếu kết quả sàng lọc": an A4 paper form with the same content as the result page and nothing more.
 * Page 1: patient, result (conclusion + scores), meaning of the scores, overview and advice.
 * Next pages: the X-ray (if any) and every clinical field of the screening, grouped as on the web ("-" when empty);
 * the six-zone lung signs as one table. Text is drawn as vector text with an embedded Vietnamese font.
 */

// ---- page geometry (mm) and palette
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 18;
const CONTENT_W = PAGE_W - 2 * MARGIN;
const BOTTOM = PAGE_H - 22;
const PT = 0.3528; // mm per point
const COLORS = {
  text: "#1f2d36",
  muted: "#5b6a74",
  primary: "#087f77",
  rule: "#c9d5da",
  labelFill: "#f2f6f7",
  headFill: "#1c2f3d",
  zebra: "#f6f9fa",
  risk: "#a8630b",
  low: "#16806f",
};
const FONT = "BeVietnamPro";

let fontCache: Promise<[string, string]> | null = null;

async function fontBase64(path: string) {
  const buffer = new Uint8Array(await (await fetch(path)).arrayBuffer());
  let binary = "";
  for (let i = 0; i < buffer.length; i += 0x8000)
    binary += String.fromCharCode(...buffer.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** Be Vietnam Pro regular + bold (public/fonts, SIL OFL), fetched once when the first report is made. */
function loadFonts() {
  fontCache ??= Promise.all([
    fontBase64("/fonts/BeVietnamPro-Regular.ttf"),
    fontBase64("/fonts/BeVietnamPro-Bold.ttf"),
  ]).catch((error) => {
    fontCache = null;
    throw error;
  });
  return fontCache;
}

/** X-ray as a JPEG data URL, at most 1400 px on its long side (keeps the file small). */
async function xrayData(url: string) {
  const image = await loadImage(url);
  const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Trình duyệt không hỗ trợ tạo báo cáo.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { data: canvas.toDataURL("image/jpeg", 0.9), width: canvas.width, height: canvas.height };
}

/** Lung-sign fields of one zone ("Rung thanh tăng – vùng 3"): printed as the six-zone table. */
const ZONE = /^(.*) – vùng (\d)$/;

/** Groups in the order of the result page's "Thông tin bệnh nhân", with its headings. */
function clinicalGroups(): { title: string; heading: string }[] {
  const order = ["Hành chính", "Hút thuốc & tiền sử", "Nghề nghiệp & phơi nhiễm", ...VISIT_GROUPS];
  const headings: Record<string, string> = {
    "Hành chính": "Thông tin hành chính",
    "Hút thuốc & tiền sử": "Tiền sử",
  };
  return [...new Set(order)]
    .filter((title) => CLINICAL_GROUP_BY_TITLE[title])
    .map((title) => ({ title, heading: headings[title] ?? title }));
}

type Align = "left" | "center" | "right";
interface Cell {
  text: string;
  /** Filler cell of an odd last row: stays blank (no "-"). */
  blank?: boolean;
  bold?: boolean;
  color?: string;
  fill?: string;
  align?: Align;
}

/** Small drawing toolkit over jsPDF: wrapped text, section titles, ruled tables, page breaks. */
class Sheet {
  y = MARGIN;
  constructor(
    readonly pdf: JsPdf,
    private readonly runningTitle: string,
  ) {}

  font(size: number, bold = false, color = COLORS.text) {
    this.pdf.setFont(FONT, bold ? "bold" : "normal");
    this.pdf.setFontSize(size);
    this.pdf.setTextColor(color);
  }

  lines(text: string, width: number, size: number, bold = false) {
    this.font(size, bold);
    return this.pdf.splitTextToSize(text, width) as string[];
  }

  lineHeight(size: number) {
    return size * PT * 1.45;
  }

  /** Starts a new page when `height` does not fit; later pages get a small running header. */
  ensure(height: number) {
    if (this.y + height <= BOTTOM) return;
    this.pdf.addPage();
    this.y = MARGIN;
    this.font(8, false, COLORS.muted);
    this.pdf.text(this.runningTitle, MARGIN, this.y, { baseline: "top" });
    this.pdf.setDrawColor(COLORS.primary);
    this.pdf.setLineWidth(0.4);
    this.pdf.line(MARGIN, this.y + 5, PAGE_W - MARGIN, this.y + 5);
    this.y += 10;
  }

  /** A paragraph; `label` (bold) runs in on the first line. */
  paragraph(
    text: string,
    { size = 9.5, color = COLORS.text, label = "", indent = 0, gap = 1.5 } = {},
  ) {
    const width = CONTENT_W - indent;
    const full = label ? `${label} ${text}` : text;
    const rows = this.lines(full, width, size);
    const height = this.lineHeight(size);
    rows.forEach((row, index) => {
      this.ensure(height);
      const x = MARGIN + indent;
      if (index === 0 && label && row.startsWith(label)) {
        this.font(size, true, color);
        this.pdf.text(label, x, this.y, { baseline: "top" });
        const offset = this.pdf.getTextWidth(`${label} `);
        this.font(size, false, color);
        this.pdf.text(row.slice(label.length + 1), x + offset, this.y, { baseline: "top" });
      } else {
        this.font(size, false, color);
        this.pdf.text(row, x, this.y, { baseline: "top" });
      }
      this.y += height;
    });
    this.y += gap;
  }

  /** "I. THÔNG TIN BỆNH NHÂN" with a thin rule under it. */
  section(title: string) {
    this.ensure(18);
    this.y += 4;
    this.font(10.5, true, COLORS.primary);
    this.pdf.text(title, MARGIN, this.y, { baseline: "top" });
    this.y += 5.6;
    this.pdf.setDrawColor(COLORS.rule);
    this.pdf.setLineWidth(0.3);
    this.pdf.line(MARGIN, this.y, PAGE_W - MARGIN, this.y);
    this.y += 3.5;
  }

  /** Group heading; kept with at least the first rows of what follows (no heading alone at a page end). */
  subsection(title: string) {
    this.ensure(24);
    this.y += 1.5;
    this.pdf.setFillColor(COLORS.primary);
    this.pdf.rect(MARGIN, this.y + 0.4, 0.9, 3.6, "F");
    this.font(9.5, true);
    this.pdf.text(title, MARGIN + 3, this.y, { baseline: "top" });
    this.y += 6;
  }

  /**
   * A ruled table. Each row is a list of cells; `widths` in mm (sum = content width). Rows never split across pages;
   * a header row (if any) is repeated after a page break.
   */
  table(rows: Cell[][], widths: number[], { size = 8.5, header }: { size?: number; header?: Cell[] } = {}) {
    const pad = 1.7;
    const line = this.lineHeight(size);
    const measure = (row: Cell[]) =>
      row.map((cell, index) =>
        cell.blank ? [""] : this.lines(cell.text || "-", widths[index] - 2 * pad, size, cell.bold),
      );
    const draw = (row: Cell[], wrapped: string[][], height: number) => {
      let x = MARGIN;
      row.forEach((cell, index) => {
        const width = widths[index];
        if (cell.fill) {
          this.pdf.setFillColor(cell.fill);
          this.pdf.rect(x, this.y, width, height, "F");
        }
        this.pdf.setDrawColor(COLORS.rule);
        this.pdf.setLineWidth(0.2);
        this.pdf.rect(x, this.y, width, height, "S");
        this.font(size, !!cell.bold, cell.color ?? COLORS.text);
        const align = cell.align ?? "left";
        const textX = align === "left" ? x + pad : align === "right" ? x + width - pad : x + width / 2;
        const top = this.y + (height - wrapped[index].length * line) / 2 + 0.2;
        wrapped[index].forEach((text, lineIndex) =>
          this.pdf.text(text, textX, top + lineIndex * line, { baseline: "top", align }),
        );
        x += width;
      });
      this.y += height;
    };
    const heightOf = (wrapped: string[][]) => Math.max(...wrapped.map((cell) => cell.length)) * line + 2 * pad;
    const head = header && { wrapped: measure(header), cells: header };
    const headHeight = head ? heightOf(head.wrapped) : 0;
    if (head) {
      this.ensure(headHeight + line + 2 * pad);
      draw(head.cells, head.wrapped, headHeight);
    }
    rows.forEach((row) => {
      const wrapped = measure(row);
      const height = heightOf(wrapped);
      const before = this.pdf.getNumberOfPages();
      this.ensure(height);
      if (head && this.pdf.getNumberOfPages() !== before) {
        this.ensure(headHeight + height);
        draw(head.cells, head.wrapped, headHeight);
      }
      draw(row, wrapped, height);
    });
  }

  /** Label | value pairs, `pairs` per row (labels on a light fill). */
  keyValues(items: [string, string][], pairs = 2) {
    const labelW = pairs === 2 ? 46 : 60;
    const valueW = CONTENT_W / pairs - labelW;
    const widths = Array.from({ length: pairs }, () => [labelW, valueW]).flat();
    const rows: Cell[][] = [];
    for (let i = 0; i < items.length; i += pairs) {
      const row: Cell[] = [];
      for (let j = 0; j < pairs; j++) {
        const item = items[i + j];
        row.push(
          item
            ? { text: item[0], fill: COLORS.labelFill, color: COLORS.muted }
            : { text: "", blank: true, fill: COLORS.labelFill },
          item ? { text: item[1] } : { text: "", blank: true },
        );
      }
      rows.push(row);
    }
    this.table(rows, widths);
  }
}

function headerCells(texts: string[], aligns: Align[] = []): Cell[] {
  return texts.map((text, index) => ({
    text,
    bold: true,
    color: "#ffffff",
    fill: COLORS.headFill,
    align: aligns[index] ?? "left",
  }));
}

export const reportService = {
  /** `imageUrl`: object URL of the screening's X-ray (see useImageUrl), null for a clinical-only screening.
   *  Only for a successful prediction. */
  async download(prediction: Prediction, imageUrl: string | null) {
    if (prediction.status !== "SUCCESS") throw new Error("Lượt chẩn đoán chưa có kết quả.");
    const [{ jsPDF }, [regular, bold], xray] = await Promise.all([
      import("jspdf"),
      loadFonts(),
      imageUrl ? xrayData(imageUrl) : Promise.resolve(null),
    ]);
    const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    pdf.addFileToVFS("BeVietnamPro-Regular.ttf", regular);
    pdf.addFont("BeVietnamPro-Regular.ttf", FONT, "normal");
    pdf.addFileToVFS("BeVietnamPro-Bold.ttf", bold);
    pdf.addFont("BeVietnamPro-Bold.ttf", FONT, "bold");
    pdf.setProperties({ title: "Phiếu kết quả sàng lọc bệnh bụi phổi silic", creator: "SilicoCare" });

    const outcome = predictionOutcome(prediction);
    const guide = RESULT_GUIDES.find((item) => item.outcome === outcome)!;
    const accent = outcome === "Co" ? COLORS.risk : COLORS.low;
    const code = prediction.user?.code ?? "";
    const sheet = new Sheet(
      pdf,
      `SilicoCare · Phiếu kết quả sàng lọc${code ? ` · ${code}` : ""} · Ngày khám ${formatDate(prediction.examDate)}`,
    );
    const draft: ClinicalDraft = Object.fromEntries(
      Object.entries(prediction.lamSang ?? {}).map(([key, value]) => [key, String(value)]),
    );

    // ---- letterhead
    sheet.font(15, true, COLORS.primary);
    pdf.text("SilicoCare", MARGIN, sheet.y, { baseline: "top" });
    sheet.font(8.5, false, COLORS.muted);
    pdf.text("Hệ thống hỗ trợ sàng lọc bệnh bụi phổi silic", MARGIN, sheet.y + 7, { baseline: "top" });
    pdf.text(`Ngày xuất: ${formatDate(new Date().toISOString())}`, PAGE_W - MARGIN, sheet.y + 7, {
      baseline: "top",
      align: "right",
    });
    sheet.y += 13;
    pdf.setDrawColor(COLORS.primary);
    pdf.setLineWidth(0.6);
    pdf.line(MARGIN, sheet.y, PAGE_W - MARGIN, sheet.y);
    sheet.y += 8;
    sheet.font(14.5, true);
    pdf.text("PHIẾU KẾT QUẢ SÀNG LỌC BỆNH BỤI PHỔI SILIC", PAGE_W / 2, sheet.y, {
      baseline: "top",
      align: "center",
    });
    sheet.y += 9;

    // ---- I. patient
    sheet.section("I. THÔNG TIN BỆNH NHÂN");
    sheet.keyValues([
      ["Họ và tên", prediction.user?.fullName || "-"],
      ["Mã bệnh nhân", code || "-"],
      ["Giới tính", summaryValue("gioitinh", draft, "Hành chính")],
      ["Năm sinh", summaryValue("namsinh", draft, "Hành chính")],
      ["Ngày khám", formatDate(prediction.examDate)],
      ["Dữ liệu", prediction.coAnh ? "Lâm sàng và ảnh X-quang" : "Chỉ lâm sàng"],
    ]);

    // ---- II. result
    sheet.section("II. KẾT QUẢ SÀNG LỌC");
    const boxH = 20;
    sheet.ensure(boxH + 4);
    pdf.setDrawColor(accent);
    pdf.setLineWidth(0.4);
    pdf.setFillColor(outcome === "Co" ? "#fdf6ec" : "#eef7f4");
    pdf.roundedRect(MARGIN, sheet.y, CONTENT_W, boxH, 1.5, 1.5, "FD");
    sheet.font(8, false, COLORS.muted);
    pdf.text("KẾT LUẬN", MARGIN + 5, sheet.y + 3.5, { baseline: "top" });
    sheet.font(14, true, accent);
    pdf.text(guide.title.toUpperCase(), MARGIN + 5, sheet.y + 7.5, { baseline: "top" });
    sheet.font(8.5, false, COLORS.muted);
    pdf.text(resultBasis(prediction), MARGIN + 5, sheet.y + 14, { baseline: "top" });
    sheet.font(24, true, accent);
    pdf.text(formatChance(prediction.xacSuat ?? 0), PAGE_W - MARGIN - 6, sheet.y + boxH / 2, {
      baseline: "middle",
      align: "right",
    });
    sheet.y += boxH + 4;

    const order = { ghep: 0, anh: 1, lamsang: 2 };
    const scoreRows: Cell[][] = scoreTiles(prediction)
      .sort((a, b) => order[a.key] - order[b.key])
      .map((tile) => {
        const above = tile.threshold !== null && tile.value >= tile.threshold;
        return [
          { text: tile.label, bold: tile.key === "ghep" || !prediction.coAnh },
          { text: formatChance(tile.value), bold: true, align: "center" },
          { text: tile.threshold === null ? "Không có" : formatChance(tile.threshold), align: "center" },
          {
            text: tile.threshold === null ? "—" : above ? "Cao hơn ngưỡng" : "Thấp hơn ngưỡng",
            align: "center",
            color: tile.threshold === null ? COLORS.muted : above ? COLORS.risk : COLORS.low,
            bold: tile.threshold !== null,
          },
        ];
      });
    if (!prediction.coAnh)
      scoreRows.push([
        { text: "Phim X-quang" },
        { text: "Chưa có", align: "center" },
        { text: "—", align: "center", color: COLORS.muted },
        { text: "—", align: "center", color: COLORS.muted },
      ]);
    sheet.table(scoreRows, [CONTENT_W - 3 * 36, 36, 36, 36], {
      size: 9,
      header: headerCells(["Thông số", "Giá trị", "Ngưỡng", "So với ngưỡng"], [
        "left",
        "center",
        "center",
        "center",
      ]),
    });
    sheet.y += 2;
    const warnings = resultWarnings(prediction);
    if (warnings.length) {
      sheet.paragraph(warnings.join(" "), { label: "Lưu ý về ảnh:", size: 8.5, color: COLORS.risk });
    }

    // ---- III. meaning of the scores
    sheet.section("III. Ý NGHĨA CÁC THÔNG SỐ");
    for (const item of scoreMeanings(prediction) ?? [])
      sheet.paragraph(item.text, { label: `${item.label}:`, gap: 2 });

    // ---- IV. overview and advice (the longest text of the result page)
    sheet.section("IV. SƠ LƯỢC KẾT QUẢ VÀ TƯ VẤN");
    const overview = (!prediction.coAnh && guide.overviewNoImage) || guide.overviewLong;
    for (const [title, text] of [
      ["Tình trạng sức khỏe", overview.health],
      ["Hoàn cảnh, môi trường thường gặp", overview.context],
      ["Lời khuyên", overview.advice],
    ] as const) {
      sheet.subsection(title);
      sheet.paragraph(text, { gap: 2.5 });
    }
    sheet.y += 1;
    pdf.setDrawColor(COLORS.rule);
    pdf.setLineWidth(0.2);
    sheet.ensure(10);
    pdf.line(MARGIN, sheet.y, PAGE_W - MARGIN, sheet.y);
    sheet.y += 2.5;
    sheet.paragraph(RESULT_NOTICE, { size: 8.5, color: COLORS.muted });

    // ---- V. X-ray, VI. clinical information (continue after the result)
    sheet.y += 2;
    let number = 5;
    const roman = ["", "I", "II", "III", "IV", "V", "VI"];
    if (xray) {
      sheet.section(`${roman[number++]}. PHIM X-QUANG NGỰC`);
      const maxW = 110;
      const maxH = 105;
      const ratio = Math.min(maxW / xray.width, maxH / xray.height);
      const w = xray.width * ratio;
      const h = xray.height * ratio;
      sheet.ensure(h + 10);
      const x = MARGIN + (CONTENT_W - w) / 2;
      pdf.addImage(xray.data, "JPEG", x, sheet.y, w, h);
      pdf.setDrawColor(COLORS.rule);
      pdf.setLineWidth(0.3);
      pdf.rect(x, sheet.y, w, h, "S");
      sheet.y += h + 2;
      sheet.font(8, false, COLORS.muted);
      pdf.text(`Phim X-quang ngực thẳng – ngày khám ${formatDate(prediction.examDate)}`, PAGE_W / 2, sheet.y, {
        baseline: "top",
        align: "center",
      });
      sheet.y += 7;
    }

    sheet.section(`${roman[number]}. THÔNG TIN LÂM SÀNG`);
    for (const { title, heading } of clinicalGroups()) {
      const group = CLINICAL_GROUP_BY_TITLE[title];
      const plain: ClinicalField[] = [];
      const zones = new Map<string, Record<string, string>>();
      for (const field of group.fields) {
        const zone = field.label.match(ZONE);
        if (zone) {
          const values = zones.get(zone[1]) ?? {};
          values[zone[2]] = summaryValue(field.key, draft, title);
          zones.set(zone[1], values);
        } else plain.push(field);
      }
      const items: [string, string][] = plain.map((field) => [
        fieldLabel(field),
        summaryValue(field.key, draft, title),
      ]);
      if (title === "Hành chính") items.unshift(["Tên bệnh nhân", prediction.user?.fullName || "-"]);
      sheet.subsection(heading);
      if (items.length) sheet.keyValues(items);
      if (zones.size) {
        sheet.y += 3;
        // Keep the zone table whole; when it moves to a new page, repeat the group heading above it.
        const pagesBefore = pdf.getNumberOfPages();
        sheet.ensure((zones.size + 1) * (sheet.lineHeight(8.5) + 3.4) + 2);
        if (pdf.getNumberOfPages() !== pagesBefore) sheet.subsection(`${heading} (tiếp theo)`);
        const zoneW = 18;
        const zoneRows: Cell[][] = [...zones.entries()].map(([sign, values], index) => [
          { text: sign, fill: index % 2 ? COLORS.zebra : undefined },
          ...[1, 2, 3, 4, 5, 6].map((zone) => ({
            text: values[String(zone)] ?? "-",
            align: "center" as const,
            fill: index % 2 ? COLORS.zebra : undefined,
          })),
        ]);
        sheet.table(zoneRows, [CONTENT_W - 6 * zoneW, ...Array(6).fill(zoneW)], {
          header: headerCells(
            ["Dấu hiệu", ...[1, 2, 3, 4, 5, 6].map((zone) => `Vùng ${zone}`)],
            ["left", "center", "center", "center", "center", "center", "center"],
          ),
        });
      }
      sheet.y += 4;
    }

    // ---- footer on every page
    const pages = pdf.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
      pdf.setPage(page);
      pdf.setDrawColor(COLORS.rule);
      pdf.setLineWidth(0.2);
      pdf.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);
      sheet.font(7.5, false, COLORS.muted);
      pdf.text("SilicoCare · Phiếu kết quả sàng lọc", MARGIN, PAGE_H - 11, { baseline: "top" });
      pdf.text(`Trang ${page}/${pages}`, PAGE_W - MARGIN, PAGE_H - 11, { baseline: "top", align: "right" });
    }
    pdf.save(`SilicoCare-${code || "ket-qua"}-${prediction.examDate}.pdf`);
  },
};
