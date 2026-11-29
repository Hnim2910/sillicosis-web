import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { CLINICAL_GROUPS } from "@/constants/clinicalFields";
import type { ClinicalField } from "@/constants/clinicalFields";
import { TEMPLATE_SHEET, TEMPLATE_URL } from "@/constants/clinicalTemplate";
import { isVisible, parseClinicalNumber } from "@/utils/clinicalForm";
import type { ClinicalDraft } from "@/utils/clinicalForm";

// "Xuất file (.xlsx)": the SilicoCare template itself with the form's values written into its "Giá trị" column, so the
// file looks and validates exactly like the template and "Nhập từ file" reads it back. Built in the browser; nothing is
// uploaded. Only the value cells of the field rows change: styles, drop-down lists and sheet protection are kept.

/** Template value cell (column E) of every field, in the row order of scripts/build-clinical-template.mts. */
export function templateValueCells(): Record<string, string> {
  const cells: Record<string, string> = {};
  let row = 6;
  for (const group of CLINICAL_GROUPS) {
    row++; // group title row
    for (const field of group.fields) cells[field.key] = `E${row++}`;
  }
  return cells;
}

/** Cell content as the template expects it: the option's label in drop-down cells, a number in number cells. */
export function templateCellValue(field: ClinicalField, value: string): string | number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (field.kind === "so") return parseClinicalNumber(trimmed);
  if (field.kind === "muc" && !field.open)
    return field.options?.find((option) => option.code === trimmed)?.label ?? trimmed;
  return trimmed;
}

const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");

/** Path of the template sheet inside the .xlsx, e.g. "xl/worksheets/sheet1.xml". */
function sheetPath(files: Record<string, Uint8Array>) {
  const workbook = strFromU8(files["xl/workbook.xml"]);
  const rels = strFromU8(files["xl/_rels/workbook.xml.rels"]);
  const name = escapeXml(TEMPLATE_SHEET);
  const id = workbook.match(new RegExp(`<sheet [^>]*name="${name}"[^>]*r:id="([^"]+)"`))?.[1];
  const target = id && rels.match(new RegExp(`<Relationship [^>]*Id="${id}"[^>]*Target="([^"]+)"`))?.[1];
  if (!target) throw new Error("Tệp mẫu không hợp lệ.");
  return target.startsWith("/") ? target.slice(1) : `xl/${target}`;
}

/** The template bytes with the visible values of `draft` written in; values of hidden follow-ups are left out. */
export function fillTemplate(template: Uint8Array, draft: ClinicalDraft): Uint8Array {
  const files = unzipSync(template);
  const path = sheetPath(files);
  let xml = strFromU8(files[path]);
  const cells = templateValueCells();
  for (const group of CLINICAL_GROUPS)
    for (const field of group.fields) {
      if (!isVisible(field, draft)) continue;
      const value = templateCellValue(field, draft[field.key] ?? "");
      if (value === null) continue;
      const ref = cells[field.key];
      const content =
        typeof value === "number"
          ? `><v>${value}</v></c>`
          : ` t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
      const empty = new RegExp(`<c r="${ref}"( s="\\d+")?\\s*/>`);
      if (!empty.test(xml)) throw new Error("Tệp mẫu không hợp lệ.");
      xml = xml.replace(empty, (_, style = "") => `<c r="${ref}"${style}${content}`);
    }
  files[path] = strToU8(xml);
  return zipSync(files, { level: 6 });
}

/** Downloads the template filled with the form's values. */
export async function downloadFilledTemplate(draft: ClinicalDraft, fileName: string) {
  const response = await fetch(TEMPLATE_URL);
  if (!response.ok) throw new Error("Không tải được tệp mẫu.");
  const bytes = fillTemplate(new Uint8Array(await response.arrayBuffer()), draft);
  const url = URL.createObjectURL(
    new Blob([bytes as BlobPart], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
