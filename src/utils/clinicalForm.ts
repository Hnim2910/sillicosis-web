import {
  CLINICAL_FIELD_BY_KEY,
  CLINICAL_FIELDS,
  CLINICAL_MAX_TEXT,
  COPIED_FIELDS,
} from "@/constants/clinicalFields";
import type { ClinicalField } from "@/constants/clinicalFields";
import type { LamSang } from "@/types/prediction";

// Form state of the clinical fields. Every value is a string; "" means "not recorded".

export type ClinicalDraft = Record<string, string>;

export function emptyClinicalDraft(): ClinicalDraft {
  return Object.fromEntries(CLINICAL_FIELDS.map((field) => [field.key, ""]));
}

/** Accepts a decimal comma ("3,5"); null for an empty or unreadable value. */
export function parseClinicalNumber(value: string): number | null {
  const text = value.trim().replace(",", ".");
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

/** Typing filter for number fields: digits and one decimal separator ("," or "."); anything else is dropped. */
export function sanitizeNumberInput(value: string): string {
  let seen = false;
  let out = "";
  for (const char of value) {
    if (char >= "0" && char <= "9") out += char;
    else if ((char === "," || char === ".") && !seen && out) {
      seen = true;
      out += char;
    }
  }
  return out.slice(0, 12);
}

const numberText = (value: number) => String(value).replace(".", ",");

/** "Phải trong khoảng 100–220." for a number outside the field's range, "" otherwise. */
export function rangeError(field: ClinicalField, value: number): string {
  if (field.min !== undefined && value < field.min)
    return `Phải trong khoảng ${numberText(field.min)}–${numberText(field.max ?? field.min)}.`;
  if (field.max !== undefined && value > field.max)
    return `Phải trong khoảng ${numberText(field.min ?? 0)}–${numberText(field.max)}.`;
  return "";
}

/** A follow-up question is shown only while its main question is shown and has the triggering answer. */
export function isVisible(field: ClinicalField, draft: ClinicalDraft): boolean {
  if (!field.parent) return true;
  const parent = CLINICAL_FIELD_BY_KEY[field.parent.key];
  return draft[field.parent.key] === field.parent.when && (!parent || isVisible(parent, draft));
}

/** Changes one value; the follow-ups that become hidden (also follow-ups of follow-ups) are cleared. Hidden values
 *  are never sent (toLamSang); other hidden values (e.g. imported from a file) are kept until their main question
 *  changes. */
export function setClinicalValue(draft: ClinicalDraft, key: string, value: string): ClinicalDraft {
  const next = { ...draft, [key]: value };
  const clear = (parentKey: string) => {
    for (const field of CLINICAL_FIELDS)
      if (field.parent?.key === parentKey && !isVisible(field, next) && next[field.key]) {
        next[field.key] = "";
        clear(field.key);
      }
  };
  clear(key);
  return next;
}

/** Lower case, no diacritics, no quotes, single spaces: "Viêm  dạ dày" and "viem da day" read the same. */
export function looseText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/["']/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Code of the option a typed text means (its label or its code, ignoring accents and case), or null. */
export function matchOption(field: ClinicalField, value: string): string | null {
  const wanted = looseText(value);
  if (!wanted) return null;
  const hit = field.options?.find(
    (option) => looseText(option.label) === wanted || looseText(option.code) === wanted,
  );
  return hit ? hit.code : null;
}

/** Field key → message; empty when the draft can be sent. `required` questions (main symptoms, smoking) must be
 *  answered. */
export function validateClinicalDraft(draft: ClinicalDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of CLINICAL_FIELDS) {
    const value = (draft[field.key] ?? "").trim();
    if (!value && field.required && isVisible(field, draft))
      errors[field.key] = "Vui lòng trả lời câu này.";
    if (!value || !isVisible(field, draft)) continue;
    if (field.kind === "so") {
      const number = parseClinicalNumber(value);
      if (number === null) errors[field.key] = "Phải là số.";
      else if (rangeError(field, number)) errors[field.key] = rangeError(field, number);
    }
    if ((field.kind === "chu" || field.open) && value.length > CLINICAL_MAX_TEXT)
      errors[field.key] = `Tối đa ${CLINICAL_MAX_TEXT} ký tự.`;
    if (
      field.kind === "muc" &&
      !field.open &&
      !field.options?.some((option) => option.code === value)
    )
      errors[field.key] = "Hãy chọn một giá trị trong danh sách.";
  }
  return errors;
}

/**
 * The errors to show: an empty required field stays quiet (only its * mark) until the user tries to go on
 * (`revealAll`) or has changed that field (`touched`). Other errors are kept. Blocking still uses all errors.
 */
export function shownClinicalErrors(
  errors: Record<string, string>,
  draft: ClinicalDraft,
  revealAll: boolean,
  touched: ReadonlySet<string>,
): Record<string, string> {
  if (revealAll) return errors;
  const quiet = (key: string) =>
    !!CLINICAL_FIELD_BY_KEY[key]?.required && !(draft[key] ?? "").trim() && !touched.has(key);
  return Object.fromEntries(Object.entries(errors).filter(([key]) => !quiet(key)));
}

/** Only recorded, visible values; numbers as numbers, choices as their unaccented code (typed text of an `open`
 *  choice as the code it means, otherwise as typed). */
export function toLamSang(draft: ClinicalDraft): LamSang {
  const out: LamSang = {};
  for (const field of CLINICAL_FIELDS) {
    const value = (draft[field.key] ?? "").trim();
    if (!value || !isVisible(field, draft)) continue;
    out[field.key] =
      field.kind === "so"
        ? (parseClinicalNumber(value) ?? value)
        : field.open
          ? (matchOption(field, value) ?? value)
          : value;
  }
  for (const [target, source] of Object.entries(COPIED_FIELDS))
    if (out[source] !== undefined) out[target] = out[source];
  return out;
}

/** Whether anything was recorded (the backend's EMPTY_SUBMISSION rule). */
export function hasClinicalValue(draft: ClinicalDraft) {
  return Object.keys(toLamSang(draft)).length > 0;
}

/** Key of server errors that no form field can show (see clinicalServerErrors). */
export const CLINICAL_OTHER_ERRORS = "lamSang";

/** Server errors arrive as `lamSang.<column>`; this maps them back to the form keys. Errors for columns the form has no field for (e.g. a column the model no longer takes) and
 *  the whole-object error `lamSang` are joined under CLINICAL_OTHER_ERRORS, each with its column name, so they
 *  are never lost. Messages never contain the entered value. */
export function clinicalServerErrors(fieldErrors: Record<string, string>): Record<string, string> {
  const prefix = "lamSang.";
  const known = new Set(CLINICAL_FIELDS.map((field) => field.key));
  const out: Record<string, string> = {};
  const other: string[] = [];
  for (const [key, message] of Object.entries(fieldErrors)) {
    if (key === CLINICAL_OTHER_ERRORS) other.push(message);
    else if (key.startsWith(prefix)) {
      const column = key.slice(prefix.length);
      if (known.has(column)) out[column] = message;
      else other.push(`${column}: ${message}`);
    }
  }
  if (other.length) out[CLINICAL_OTHER_ERRORS] = other.join(" ");
  return out;
}
