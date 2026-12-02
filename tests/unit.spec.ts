import { expect, test } from "@playwright/test";
import { validPastDate, validVnMobile } from "@/utils/validation";
import { wrapText } from "@/utils/wrapText";
import { diagnosisSteps, stepIndex, stepPercent } from "@/utils/diagnosisSteps";
import {
  clinicalServerErrors,
  emptyClinicalDraft,
  hasClinicalValue,
  isVisible,
  matchOption,
  shownClinicalErrors,
  setClinicalValue,
  toLamSang,
  validateClinicalDraft,
} from "@/utils/clinicalForm";
import {
  CLINICAL_FIELDS,
  CLINICAL_FIELD_BY_KEY,
  CLINICAL_GROUP_BY_TITLE,
  DOCTOR_GROUP,
  TIEU_SU_KEYS,
} from "@/constants/clinicalFields";
import { predictionOutcome } from "@/services/predictionService";
import type { Prediction } from "@/types/prediction";
import {
  clinicalRows,
  formatChance,
  mainChance,
  resultInsight,
  resultBrief,
  resultWarnings,
  resultBasis,
  scoreMeanings,
  scoreTiles,
  FILM_LABELS,
  filmKey,
  shortResult,
} from "@/utils/predictionDisplay";
import { sanitizeNumberInput } from "@/utils/clinicalForm";
import {
  needsProfileSetup,
  profileTieuSuDraft,
  profileWithTieuSu,
  tieuSuChanges,
  validateTieuSuDraft,
} from "@/utils/tieuSu";
import type { User } from "@/types/user";

// Pure functions only: no browser, no backend.

/** Questions that must be answered before a screening (main symptoms and smoking). */
const REQUIRED = [
  "hutthuoc",
  "ho",
  "khacdom",
  "khotho",
  "daunguc",
  "chaymui",
  "khan",
  "khokhe",
  "metmoi",
  "sutcan",
];
/** Every required question answered "Không": a draft that can be sent. */
const ANSWERED: Record<string, string> = {
  hutthuoc: "Khong hut thuoc",
  ho: "Khong",
  khacdom: "Khong",
  khotho: "Khong",
  daunguc: "Khong",
  chaymui: "Khong",
  khan: "Khong",
  khokhe: "Khong",
  metmoi: "Khong",
  sutcan: "Khong",
};

test("calendar validation rejects impossible dates and accepts leap days", () => {
  for (const value of [
    "2025-02-29",
    "2024-02-30",
    "2026-04-31",
    "1900-02-29",
    "2026-13-01",
    "9999-01-01",
    "2026-1-01",
  ]) {
    expect(validPastDate(value), value).toBe(false);
  }
  expect(validPastDate("2000-02-29")).toBe(true);
  expect(validPastDate("2024-02-29")).toBe(true);
});

test("Vietnamese mobile numbers follow the backend rule", () => {
  for (const value of ["", "0912345678", "+84912345678", "84 912 345 678"])
    expect(validVnMobile(value), value).toBe(true);
  for (const value of ["0212345678", "091234567", "12345"])
    expect(validVnMobile(value), value).toBe(false);
});

test("an unanswered required question is only flagged after Tiếp tục or once it was changed", () => {
  const empty = emptyClinicalDraft();
  const errors = { ...validateClinicalDraft(empty), fvctt: "Phải là số." };
  const none = new Set<string>();
  // Just opened: no required error (only the * mark), other errors still shown; blocking still counts them.
  expect(shownClinicalErrors(errors, empty, false, none)).toEqual({ fvctt: "Phải là số." });
  expect(Object.keys(validateClinicalDraft(empty)).sort()).toEqual([...REQUIRED].sort());
  // Tiếp tục pressed with "Ho" unanswered.
  expect(shownClinicalErrors(errors, empty, true, none).ho).toBe("Vui lòng trả lời câu này.");
  // Answered, then cleared.
  expect(shownClinicalErrors(errors, empty, false, new Set(["ho"]))).toHaveProperty("ho");
});

test("clinical form sends unaccented codes, numbers and only visible follow-ups", () => {
  const empty = emptyClinicalDraft();
  expect(toLamSang(empty)).toEqual({});
  expect(hasClinicalValue(empty)).toBe(false);
  let draft: ReturnType<typeof emptyClinicalDraft> = { ...empty, ...ANSWERED };
  expect(validateClinicalDraft(draft)).toEqual({});
  draft = setClinicalValue(draft, "ho", "Co");
  draft = setClinicalValue(draft, "tdho", "Ban dem");
  draft = setClinicalValue(draft, "fvctt", "3,5");
  draft = setClinicalValue(draft, "cviec", "  công nhân nghiền đá ");
  draft = setClinicalValue(draft, "theluc", "5");
  expect(hasClinicalValue(draft)).toBe(true);
  expect(toLamSang(draft)).toEqual({
    ...ANSWERED,
    ho: "Co",
    tdho: "Ban dem",
    fvctt: 3.5,
    cviec: "công nhân nghiền đá",
    theluc: "5",
  });
  expect(toLamSang(draft)).not.toHaveProperty("tinh");
  // Changing the main answer clears its follow-ups.
  draft = setClinicalValue(draft, "ho", "Khong");
  expect(draft.tdho).toBe("");
  expect(toLamSang(draft).tdho).toBeUndefined();
  const errors = validateClinicalDraft({ ...draft, fvctt: "abc", gioitinh: "Nữ" });
  expect(Object.keys(errors).sort()).toEqual(["fvctt", "gioitinh"]);
  expect(clinicalServerErrors({ "lamSang.ho": "x", examDate: "y" })).toEqual({ ho: "x" });
  // Columns without a form field (e.g. the old province) are kept, with their name.
  expect(
    clinicalServerErrors({
      "lamSang.tinh": "Trường không có trong mô hình.",
      "lamSang.ho": "x",
    }),
  ).toEqual({ ho: "x", lamSang: "tinh: Trường không có trong mô hình." });
  expect(
    CLINICAL_FIELDS.filter((field) => field.required)
      .map((field) => field.key)
      .sort(),
  ).toEqual([...REQUIRED].sort());
  const keys = CLINICAL_FIELDS.map((field) => field.key);
  for (const absent of [
    "tinh",
    "fvc",
    "fev1",
    "fvclt",
    "fev1lt",
    "gaenler",
    "bmi",
    "fev1_fvc",
    "cviec_lv",
    "capbac",
  ])
    expect(keys).not.toContain(absent);
  expect(new Set(keys).size).toBe(keys.length);
  // Codes never carry diacritics.
  for (const field of CLINICAL_FIELDS)
    for (const option of field.options ?? []) expect(option.code, field.key).toMatch(/^[ -~]+$/);
  // The profile only stores the keys of TieuSu.java.
  expect([...TIEU_SU_KEYS].sort()).toEqual(
    [
      "cviec",
      "pxuong",
      "tuoinghe",
      "nampx",
      "tgian1",
      "tgian2",
      "cv5nam",
      "cviec1",
      "cviec2",
      "hutthuoc",
      "slthuoc",
      "tiensuhh",
      "benhhh",
      "tsnoi",
      "tsngoai",
    ].sort(),
  );
  // The lung exam is one group (no "dành cho bác sĩ"), all optional.
  const doctor = CLINICAL_GROUP_BY_TITLE[DOCTOR_GROUP];
  expect(DOCTOR_GROUP).toBe("Khám lâm sàng");
  expect(doctor.fields.some((field) => field.required)).toBe(false);
  for (const key of ["ranam", "ranno", "ranrit", "ranngay", "rungt1", "goduc6", "vtngay6"])
    expect(doctor.fields.map((field) => field.key)).toContain(key);
  expect(doctor.fields.map((field) => field.key)).not.toContain("bnn");
  // bnn sits with the symptoms; "Hành chính" is gender and birth year only.
  const keysOf = (title: string) => CLINICAL_GROUP_BY_TITLE[title].fields.map((field) => field.key);
  expect(keysOf("Triệu chứng & tiền sử")).toContain("bnn");
  expect(keysOf("Hành chính")).toEqual(["gioitinh", "namsinh"]);
  expect(CLINICAL_GROUP_BY_TITLE["Địa điểm"]).toBeUndefined();
  // Choices follow the codebook's value labels (all of them, in its order).
  const options = (key: string) => CLINICAL_FIELD_BY_KEY[key].options!.map((option) => option.code);
  expect(options("loaidom")).toEqual(["Dom nhay", "Dom mu", "Dom mau", "Dom ba dau"]);
  expect(options("go")).toEqual(["Binh thuong", "Go duc", "Go vang", "Ca go duc va go vang"]);
  expect(options("rungthan")).toEqual(["Binh thuong", "Tang", "Giam", "Vua tang vua giam"]);
  expect(options("longnguc")).toEqual(["Can doi", "Khong can doi", "Khac"]);
  expect(options("khoangls")).toEqual(["Binh thuong", "Gian rong", "Hep", "Khac"]);
  expect(options("riraopn")).toEqual(["Binh thuong", "Giam", "Khac"]);
  expect(options("tsho")).toEqual(["Lien tuc", "Tung con", "Khac"]);
  expect(options("F4BHLD")).toContain("Hiem khi");
  expect(options("A6")).toContain("Khac");
  for (const key of ["ranam", "ranno", "ranrit", "ranngay", "vtam1", "rungt1", "goduc6"])
    expect(options(key)).toEqual(["Co", "Khong"]);
  // Twin levels: the code sent is the most frequent one in the PG spec.
  const codes = (key: string) => CLINICAL_FIELD_BY_KEY[key].options?.map((option) => option.code);
  expect(codes("tsngoai")).toEqual(["KHONG", "MO RT", "mo de"]);
  expect(codes("A7")).toContain('"Khai thac, che tac da"');
  expect(codes("mdkhotho")).toContain('"Kho tho thuong xuyen, ca khi nghi ngoi"');
  expect(codes("ytotang")).toEqual(["met moi dau tang", "nghi ngoi do dau", "khong"]);
  // Physical fitness: the five classes of the data, sent as numbers 1–5.
  expect(codes("theluc")).toEqual(["1", "2", "3", "4", "5"]);
  expect(CLINICAL_FIELD_BY_KEY.theluc.options?.[0].label).toBe("Loại I – Rất khỏe");
  // Units the web shows.
  expect(CLINICAL_FIELD_BY_KEY.slthuoc.unit).toBe("điếu/ngày");
  expect(CLINICAL_FIELD_BY_KEY.tgsut.unit).toBe("ngày");
  expect(CLINICAL_FIELD_BY_KEY.tgdau.unit).toBe("phút");
});

test("follow-ups: n1/n2/n3 after “Khác”, earlier jobs after “Có”, cleared down the chain", () => {
  let draft: ReturnType<typeof emptyClinicalDraft> = { ...emptyClinicalDraft(), ...ANSWERED };
  const shown = (key: string) => isVisible(CLINICAL_FIELD_BY_KEY[key], draft);
  draft = setClinicalValue(draft, "ho", "Co");
  draft = setClinicalValue(draft, "tsho", "Tung con");
  expect(shown("n1")).toBe(false);
  draft = setClinicalValue(draft, "tsho", "Khac");
  expect(shown("n1")).toBe(true);
  draft = setClinicalValue(draft, "n1", "Thỉnh thoảng");
  expect(toLamSang(draft).n1).toBe("thinh thoang");
  // "Ho" = Không hides tsho and, through it, n1: both cleared.
  draft = setClinicalValue(draft, "ho", "Khong");
  expect([draft.tsho, draft.n1]).toEqual(["", ""]);
  expect(CLINICAL_FIELD_BY_KEY.n2.parent).toEqual({ key: "tcdau", when: "Khac" });
  expect(CLINICAL_FIELD_BY_KEY.n3.parent).toEqual({ key: "ytodau", when: "Khac" });
  for (const key of ["cviec1", "tgian1", "cviec2", "tgian2"])
    expect(CLINICAL_FIELD_BY_KEY[key].parent, key).toEqual({ key: "cv5nam", when: "Co" });
});

test("open choices: an option by label or code (no accents, any case), otherwise the typed text", () => {
  const tsnoi = CLINICAL_FIELD_BY_KEY.tsnoi;
  expect(tsnoi.open).toBe(true);
  expect(matchOption(tsnoi, "viêm DẠ dày")).toBe("viem da day");
  expect(matchOption(tsnoi, "Tăng  huyết áp")).toBe("THA");
  expect(matchOption(tsnoi, "tha")).toBe("THA");
  expect(matchOption(tsnoi, "Viêm loét tá tràng")).toBeNull();
  const draft = {
    ...emptyClinicalDraft(),
    ...ANSWERED,
    tsnoi: "Viêm loét tá tràng",
    tsngoai: "mổ ruột thừa",
  };
  expect(validateClinicalDraft(draft)).toEqual({});
  expect(toLamSang(draft)).toMatchObject({ tsnoi: "Viêm loét tá tràng", tsngoai: "MO RT" });
  expect(validateClinicalDraft({ ...draft, tsnoi: "x".repeat(501) })).toHaveProperty("tsnoi");
  // Closed choices still refuse anything outside their list.
  expect(validateClinicalDraft({ ...draft, A6: "Độc thân" })).toHaveProperty("A6");
  expect(
    CLINICAL_FIELDS.filter((field) => field.open)
      .map((field) => field.key)
      .sort(),
  ).toEqual(["benhhh", "n1", "n2", "n3", "tsngoai", "tsnoi"]);
});

test("outcome follows the model's label (score ≥ threshold of its group)", () => {
  const of = (status: string, baoNguyCo: boolean | null) =>
    predictionOutcome({ status, baoNguyCo } as unknown as Prediction);
  expect(of("FAILED", null)).toBe("FAILED");
  expect(of("SUCCESS", true)).toBe("Co");
  expect(of("SUCCESS", false)).toBe("Khong");
});

test("report wrapping preserves long notes and paragraph breaks", () => {
  const longWord = "ghi-chú-".repeat(80);
  const lines = wrapText(`Ghi chú\n\n${longWord}`, (text) => text.length * 9, 450);
  expect(lines[0]).toBe("Ghi chú");
  expect(lines[1]).toBe("");
  expect(lines.slice(2).join("")).toBe(longWord);
  expect(lines.every((line) => line.length <= 50)).toBe(true);
});

test("the percentage is shown with or without an X-ray; warnings shown as they are", () => {
  const base = {
    id: "p",
    user: null,
    examDate: "2026-01-01",
    lamSang: { ho: "Co", fvctt: 85, gioitinh: "Nu" },
    image: null,
    status: "SUCCESS",
    modelName: "m",
    modelVersion: "1",
    errorCode: null,
    createdAt: "2026-01-01T00:00:00Z",
    xacSuat: 0.14,
    nguong: 0.0631,
    baoNguyCo: true,
    xacSuatTheoFold: [0.1, 0.2],
    coAnh: false,
    chuYVung: null,
    canhBao: [],
    experimental: false,
    disclaimer: "",
  } as unknown as Prediction;
  expect(formatChance(0.163)).toBe("16%");
  expect(formatChance(0.004)).toBe("<1%");
  // The percentage is shown with or without an X-ray.
  expect(mainChance(base)).toBe(0.14);
  expect(mainChance({ ...base, coAnh: true, xacSuat: 0.31 })).toBe(0.31);
  expect(mainChance({ ...base, status: "FAILED", xacSuat: null })).toBeNull();
  const warned = { ...base, canhBao: ["Ảnh có vẻ bị đảo âm bản; đã tự đảo lại.", " "] };
  expect(resultWarnings(warned)).toEqual(["Ảnh có vẻ bị đảo âm bản; đã tự đảo lại."]);
  expect(resultWarnings({ ...base, canhBao: null })).toEqual([]);
  // Values sent are shown with their Vietnamese labels, in form order.
  expect(clinicalRows(base).map(([label]) => label)).toContain("Giới tính");
});

test("X-ray, clinical and combined scores, explained in plain words as in New Way", () => {
  const base = {
    status: "SUCCESS",
    coAnh: true,
    xacSuat: 0.38,
    nguong: 0.1627,
    baoNguyCo: true,
    xacSuatLamSang: 0.004,
    nguongLamSang: 0.0631,
    xacSuatAnh: 0.68,
    lamSang: {},
  } as unknown as Prediction;
  // Tiles in the New Way order; the X-ray score has no threshold.
  expect(scoreTiles(base)).toEqual([
    { key: "anh", label: "Điểm ảnh X-quang", value: 0.68, threshold: null },
    { key: "lamsang", label: "Điểm lâm sàng", value: 0.004, threshold: 0.0631 },
    { key: "ghep", label: "Điểm ghép", value: 0.38, threshold: 0.1627 },
  ]);
  // One entry per score shown on the left, in the same order; each explains its threshold.
  const film = scoreMeanings(base)!;
  expect(film.map((item) => item.key)).toEqual(["ghep", "anh", "lamsang"]);
  expect(film[0].text).toContain("Ngưỡng 16%");
  expect(film[1].label).toBe("Điểm ảnh X-quang");
  expect(film[1].text).toContain("không có ý nghĩa kết luận như điểm ghép");
  expect(film[2].text).toContain("Ngưỡng 6%");
  for (const item of film) {
    // No figures from the training data, no "experimental" wording.
    expect(item.text).not.toMatch(/người có phim mắc bệnh|người không mắc bệnh có điểm|thử nghiệm/);
    expect(item.label).not.toMatch(/thử nghiệm/);
  }
  expect(resultBasis(base)).toBe("Chẩn đoán dựa trên dữ liệu lâm sàng và ảnh X-quang");
  // X-ray screenings made before the component scores existed: only the combined score.
  const old = {
    ...base,
    xacSuatLamSang: null,
    nguongLamSang: null,
    xacSuatAnh: null,
  } as Prediction;
  expect(scoreTiles(old).map((tile) => tile.key)).toEqual(["ghep"]);
  expect(scoreMeanings(old)!.map((item) => item.key)).toEqual(["ghep"]);
  // Clinical only: the clinical score against its own threshold, and no X-ray.
  const clinical = { ...base, coAnh: false, xacSuat: 0.09, nguong: 0.0631 } as Prediction;
  expect(scoreTiles(clinical)).toEqual([
    { key: "lamsang", label: "Điểm lâm sàng", value: 0.09, threshold: 0.0631 },
  ]);
  const meanings = scoreMeanings(clinical)!;
  expect(meanings.map((item) => item.key)).toEqual(["lamsang", "image"]);
  expect(meanings[0].text).toContain("Ngưỡng 6%");
  expect(meanings[0].text).toContain("không phải là kết luận cuối cùng");
  expect(resultBasis(clinical)).toBe("Chẩn đoán dựa trên chỉ dữ liệu lâm sàng");
  expect(scoreMeanings({ ...base, status: "FAILED", xacSuat: null } as Prediction)).toBeNull();
  expect(scoreTiles({ ...base, status: "FAILED", xacSuat: null } as Prediction)).toEqual([]);
});

test("comment and advice follow the image, the threshold and what was recorded", () => {
  const base = {
    status: "SUCCESS",
    coAnh: true,
    xacSuat: 0.55,
    nguong: 0.1627,
    baoNguyCo: true,
    lamSang: { tuoinghe: 12, ho: "Co", khotho: "Co", hutthuoc: "Co hut thuoc" },
  } as unknown as Prediction;
  const atRisk = resultInsight(base)!;
  expect(atRisk.comment).toContain("55%");
  expect(atRisk.comment).toContain("cao hơn ngưỡng sàng lọc 16%");
  expect(atRisk.comment).toContain("tuổi nghề 12 năm, có ho và khó thở và đang hút thuốc");
  expect(atRisk.advice[0]).toContain("chuyên khoa hô hấp");
  expect(atRisk.advice.some((line) => line.startsWith("Ngừng hút thuốc"))).toBe(true);
  const clinicalLow = resultInsight({
    ...base,
    coAnh: false,
    xacSuat: 0.04,
    nguong: 0.0631,
    baoNguyCo: false,
    lamSang: { ho: "Co" },
  } as Prediction)!;
  expect(clinicalLow.comment).toContain("chưa dựa trên phim X-quang");
  expect(clinicalLow.comment).toContain("4%, thấp hơn ngưỡng sàng lọc 6%");
  expect(clinicalLow.advice[0]).toContain("chụp X-quang ngực thẳng");
  expect(clinicalLow.advice.some((line) => line.includes("Bạn có ghi nhận ho"))).toBe(true);
  expect(clinicalLow.advice.some((line) => line.startsWith("Ngừng hút thuốc"))).toBe(false);
  expect(resultInsight({ ...base, status: "FAILED" } as Prediction)).toBeNull();
  const brief = resultBrief(base)!;
  expect(brief.comment).toContain("cao hơn ngưỡng sàng lọc 16%");
  expect(brief.advice).toHaveLength(2);
});

test("number fields only keep digits and one decimal separator; ranges are checked", () => {
  expect(sanitizeNumberInput("12a,5.3kg")).toBe("12,53");
  expect(sanitizeNumberInput(",5")).toBe("5");
  expect(sanitizeNumberInput("-3")).toBe("3");
  const errors = validateClinicalDraft({
    ...emptyClinicalDraft(),
    ...ANSWERED,
    cao: "300",
    fvctt: "3,5",
    tuoinghe: "71",
  });
  expect(errors).toEqual({
    cao: "Phải trong khoảng 100–220.",
    tuoinghe: "Phải trong khoảng 0–70.",
  });
});

test("tiểu sử: pre-filled from the profile, differences listed, saved with the codes of the form", () => {
  const user = {
    id: "u",
    code: "BN-000001",
    name: "Người Thử",
    email: "a@example.com",
    phone: "",
    role: "patient",
    active: true,
    birthDate: "1980-05-06",
    gender: "female",
    createdAt: "",
    lastLoginAt: "",
    lockedUntil: "",
    tieuSu: {
      cviec: "Thợ mài đá",
      tuoinghe: 12.5,
      hutthuoc: "Khong hut thuoc",
    },
  } as User;
  const draft = { ...emptyClinicalDraft(), ...profileTieuSuDraft(user) };
  expect(draft).toMatchObject({
    gioitinh: "Nu",
    namsinh: "1980",
    cviec: "Thợ mài đá",
    tuoinghe: "12,5",
  });
  expect(draft).not.toHaveProperty("tinh");
  // In the profile nothing is required: an unanswered "Hút thuốc" is not an error there (it is when screening).
  expect(validateTieuSuDraft(emptyClinicalDraft())).toEqual({});
  expect(validateClinicalDraft(emptyClinicalDraft())).toHaveProperty("hutthuoc");
  expect(tieuSuChanges(user, draft)).toEqual([]);
  // Same number written differently is not a change; a new value and a cleared one are.
  let edited = setClinicalValue(draft, "tuoinghe", "12,50");
  edited = setClinicalValue(edited, "pxuong", "Nghiền sàng");
  edited = setClinicalValue(edited, "cviec", "");
  edited = setClinicalValue(edited, "fvctt", "3,8"); // not tiểu sử
  edited = setClinicalValue(edited, "namsinh", "1999"); // never offered: comes from the birth date
  edited = setClinicalValue(edited, "gioitinh", "Nam"); // never offered: read-only from the profile
  expect(tieuSuChanges(user, edited)).toEqual([
    { key: "cviec", label: "Công việc hiện tại", saved: "Thợ mài đá", current: "-" },
    { key: "pxuong", label: "Phân xưởng / bộ phận", saved: "-", current: "Nghiền sàng" },
  ]);
  // Gender stays the profile's.
  expect(profileWithTieuSu(user, edited)).toEqual({
    name: "Người Thử",
    email: "a@example.com",
    phone: "",
    birthDate: "1980-05-06",
    gender: "female",
    tieuSu: {
      pxuong: "Nghiền sàng",
      tuoinghe: 12.5,
      hutthuoc: "Khong hut thuoc",
    },
  });
  // A session object created before tiểu sử existed (e.g. kept across a hot reload) must not crash the form.
  const stale = { ...user, tieuSu: undefined } as unknown as User;
  expect(profileTieuSuDraft(stale)).toMatchObject({ gioitinh: "Nu", namsinh: "1980", cviec: "" });
  expect(tieuSuChanges(stale, draft).map((change) => change.key)).toContain("cviec");
  expect(needsProfileSetup(user)).toBe(false);
  expect(needsProfileSetup({ ...user, gender: "", birthDate: "", tieuSu: {} })).toBe(true);
  expect(needsProfileSetup({ ...user, role: "admin", gender: "", birthDate: "", tieuSu: {} })).toBe(
    false,
  );
});

test("history table: label plus the percentage", () => {
  const base = { id: "h", examDate: "2026-06-01", lamSang: {} } as unknown as Prediction;
  const ok = {
    ...base,
    status: "SUCCESS",
    xacSuat: 0.27,
    nguong: 0.1627,
    baoNguyCo: true,
    coAnh: true,
    image: { id: "i" },
  } as unknown as Prediction;
  const clinical = {
    ...base,
    status: "SUCCESS",
    xacSuat: 0.04,
    nguong: 0.0631,
    baoNguyCo: false,
    coAnh: false,
    image: null,
  } as unknown as Prediction;
  const failed = { ...base, status: "FAILED", xacSuat: null, image: null } as unknown as Prediction;
  expect(shortResult(ok)).toMatch(/^Có nguy cơ · 27\s?%$/);
  expect(shortResult(clinical)).toMatch(/^Nguy cơ thấp · 4\s?%$/);
  expect(shortResult(failed)).toBe("Bị lỗi");
  expect(FILM_LABELS[filmKey(ok)]).toBe("Có phim");
  expect(FILM_LABELS[filmKey(failed)]).toBe("Không phim");
});

test("diagnosis steps follow the server: skipped steps are passed over, the percentage never reaches 100% alone", () => {
  const withImage = diagnosisSteps(true);
  expect(withImage.map((step) => step.stage)).toEqual([
    "received",
    "check",
    "ocr",
    "features",
    "scoring",
  ]);
  expect(diagnosisSteps(false).map((step) => step.stage)).toEqual(["received", "scoring"]);
  expect(stepIndex(withImage, "ocr")).toBe(2);
  expect(stepIndex(withImage, null)).toBeNull();
  expect(stepIndex(withImage, "unknown")).toBeNull();
  // a clinical-only screening has no image steps: the server's "scoring" is its last step
  expect(stepIndex(diagnosisSteps(false), "scoring")).toBe(1);
  expect(stepIndex(diagnosisSteps(false), "ocr")).toBeNull();
  for (const step of withImage) {
    expect(stepPercent(step, 0)).toBe(0);
    expect(stepPercent(step, step.ms)).toBeGreaterThan(55);
    expect(stepPercent(step, step.ms)).toBeLessThan(70);
    expect(stepPercent(step, 10 * 60_000)).toBeLessThanOrEqual(95.01);
    expect(stepPercent(step, 2000)).toBeLessThanOrEqual(stepPercent(step, 4000));
  }
});
