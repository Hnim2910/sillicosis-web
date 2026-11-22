import { expect, test } from "@playwright/test";
import { validPastDate, validVnMobile } from "@/utils/validation";
import { wrapText } from "@/utils/wrapText";
import {
  clinicalServerErrors,
  emptyClinicalDraft,
  hasClinicalValue,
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
  chanceInTen,
  formatChance,
  mainChance,
  resultInsight,
  recordedFactsLine,
  previousSuccess,
  pointsBetween,
  changeLabel,
  resultBrief,
  resultWarnings,
  FILM_LABELS,
  filmKey,
  shortResult,
} from "@/utils/predictionDisplay";
import { sanitizeNumberInput } from "@/utils/clinicalForm";
import {
  needsProfileSetup,
  profileTieuSuDraft,
  profileWithTieuSu,
  provinceLabel,
  tieuSuChanges,
  validateTieuSuDraft,
} from "@/utils/tieuSu";
import type { User } from "@/types/user";

// Pure functions only: no browser, no backend.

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

test("an empty province is only flagged after Tiếp tục or once the field was changed", () => {
  const empty = emptyClinicalDraft();
  const errors = { ...validateClinicalDraft(empty), fvctt: "Phải là số." };
  const none = new Set<string>();
  // Just opened: no province error (only the * mark), other errors still shown; blocking still counts it.
  expect(shownClinicalErrors(errors, empty, false, none)).toEqual({ fvctt: "Phải là số." });
  expect(Object.keys(validateClinicalDraft(empty))).toEqual(["tinh"]);
  // Tiếp tục pressed with the province empty.
  expect(shownClinicalErrors(errors, empty, true, none).tinh).toBe(
    "Vui lòng chọn tỉnh nơi làm việc.",
  );
  // Chosen, then cleared.
  expect(shownClinicalErrors(errors, empty, false, new Set(["tinh"]))).toHaveProperty("tinh");
});

test("clinical form sends unaccented codes, numbers and only visible follow-ups", () => {
  const empty = emptyClinicalDraft();
  // The province is the only required field.
  expect(validateClinicalDraft(empty)).toEqual({ tinh: "Vui lòng chọn tỉnh nơi làm việc." });
  expect(toLamSang(empty)).toEqual({});
  expect(hasClinicalValue(setClinicalValue(empty, "tinh", "Thai Nguyen"))).toBe(false);
  let draft = setClinicalValue(empty, "tinh", "Thai Nguyen");
  expect(validateClinicalDraft(draft)).toEqual({});
  draft = setClinicalValue(draft, "ho", "Co");
  draft = setClinicalValue(draft, "tdho", "Ban dem");
  draft = setClinicalValue(draft, "fvctt", "3,5");
  draft = setClinicalValue(draft, "cviec", "  công nhân nghiền đá ");
  draft = setClinicalValue(draft, "theluc", "2");
  expect(hasClinicalValue(draft)).toBe(true);
  expect(toLamSang(draft)).toEqual({
    tinh: "Thai Nguyen",
    ho: "Co",
    tdho: "Ban dem",
    fvctt: 3.5,
    cviec: "công nhân nghiền đá",
    theluc: "2",
  });
  // Changing the main answer clears its follow-ups.
  draft = setClinicalValue(draft, "ho", "Khong");
  expect(draft.tdho).toBe("");
  expect(toLamSang(draft).tdho).toBeUndefined();
  const errors = validateClinicalDraft({
    ...draft,
    fvctt: "abc",
    gioitinh: "Nữ",
    tinh: "Thái Nguyên",
  });
  expect(Object.keys(errors).sort()).toEqual(["fvctt", "gioitinh", "tinh"]);
  expect(clinicalServerErrors({ "lamSang.ho": "x", examDate: "y" })).toEqual({ ho: "x" });
  // The province error goes to its field; columns without a form field are kept, with their name.
  expect(
    clinicalServerErrors({
      "lamSang.tinh": "Vui lòng chọn tỉnh.",
      "lamSang.cotla": "Trường không có trong mô hình.",
    }),
  ).toEqual({ tinh: "Vui lòng chọn tỉnh.", lamSang: "cotla: Trường không có trong mô hình." });
  // Exactly the 5 provinces of the training data; nothing the PG model does not take or computes itself.
  expect(CLINICAL_FIELD_BY_KEY.tinh.options?.map((option) => option.code)).toEqual([
    "Binh Dinh",
    "Dong Nai",
    "Hai Duong",
    "Phu Yen",
    "Thai Nguyen",
  ]);
  expect(CLINICAL_FIELDS.filter((field) => field.required).map((field) => field.key)).toEqual([
    "tinh",
  ]);
  const keys = CLINICAL_FIELDS.map((field) => field.key);
  for (const absent of [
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
      "tinh",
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
  // The doctor's lung exam is one collapsed group, all optional.
  const doctor = CLINICAL_GROUP_BY_TITLE[DOCTOR_GROUP];
  expect(doctor.collapsible).toBe(true);
  expect(doctor.fields.some((field) => field.required)).toBe(false);
  for (const key of ["ranam", "ranno", "ranrit", "ranngay", "rungt1", "goduc6", "vtngay6"])
    expect(doctor.fields.map((field) => field.key)).toContain(key);
  expect(doctor.fields.map((field) => field.key)).not.toContain("bnn");
  // bnn sits with the symptoms; the province is the first "Hành chính" field and is stored in tieuSu.
  const keysOf = (title: string) => CLINICAL_GROUP_BY_TITLE[title].fields.map((field) => field.key);
  expect(keysOf("Triệu chứng & tiền sử")).toContain("bnn");
  expect(keysOf("Hành chính")[0]).toBe("tinh");
  expect(TIEU_SU_KEYS[0]).toBe("tinh");
  expect(CLINICAL_GROUP_BY_TITLE["Địa điểm"]).toBeUndefined();
  // Twin levels: the code sent is the most frequent one in the PG spec.
  const codes = (key: string) => CLINICAL_FIELD_BY_KEY[key].options?.map((option) => option.code);
  expect(codes("tsngoai")).toEqual(["KHONG", "MO RT", "mo de"]);
  expect(codes("A7")).toContain('"Khai thac, che tac da"');
  expect(codes("mdkhotho")).toContain('"Kho tho thuong xuyen, ca khi nghi ngoi"');
  expect(codes("ytotang")).toEqual(expect.arrayContaining(["nghi ngoi do dau", "NGHI NGOI"]));
});

test("outcome is only whether the model answered (PG has no threshold)", () => {
  const of = (status: string, xacSuat: number | null) =>
    predictionOutcome({ status, xacSuat } as unknown as Prediction);
  expect(of("FAILED", null)).toBe("FAILED");
  expect(of("SUCCESS", 0.9)).toBe("SUCCESS");
  expect(of("SUCCESS", 0.1)).toBe("SUCCESS");
});

test("report wrapping preserves long notes and paragraph breaks", () => {
  const longWord = "ghi-chú-".repeat(80);
  const lines = wrapText(`Ghi chú\n\n${longWord}`, (text) => text.length * 9, 450);
  expect(lines[0]).toBe("Ghi chú");
  expect(lines[1]).toBe("");
  expect(lines.slice(2).join("")).toBe(longWord);
  expect(lines.every((line) => line.length <= 50)).toBe(true);
});

test("result shows one chance with or without an X-ray; warnings reworded", () => {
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
    xacSuatTheoFold: [0.1, 0.2],
    coAnh: false,
    chuYVung: null,
    canhBao: [],
    experimental: false,
    disclaimer: "",
  } as unknown as Prediction;
  expect(formatChance(0.163)).toBe("16%");
  expect(formatChance(0.004)).toBe("<1%");
  expect(mainChance(base)).toBe(0.14);
  expect(mainChance({ ...base, coAnh: true, xacSuat: 0.31 })).toBe(0.31);
  expect(mainChance({ ...base, status: "FAILED", xacSuat: null })).toBeNull();
  expect(chanceInTen(0.31)).toBe("khoảng 3 người");
  expect(chanceInTen(0.04)).toBe("chưa đến 1 người");
  expect(chanceInTen(0.97)).toBe("gần như cả 10 người");
  const warned = {
    ...base,
    canhBao: [
      "Dữ liệu học gần như không có ca có phim ở Phú Yên; kết quả kèm ảnh ở tỉnh này kém tin cậy.",
      "Ảnh có vẻ bị đảo âm bản; đã tự đảo lại.",
    ],
  };
  expect(resultWarnings(warned)).toEqual([
    "Dữ liệu khám ở Phú Yên gần như không có phim X-quang; kết quả kèm ảnh kém tin cậy.",
    "Ảnh có vẻ bị đảo âm bản; đã tự đảo lại.",
  ]);
  expect(resultWarnings({ ...base, canhBao: null })).toEqual([]);
  // Values sent are shown with their Vietnamese labels, in form order.
  expect(clinicalRows(base).map(([label]) => label)).toContain("Giới tính");
});

test("comment and advice follow the image and what was recorded, never a threshold", () => {
  const base = {
    status: "SUCCESS",
    coAnh: true,
    xacSuat: 0.31,
    lamSang: { tuoinghe: 12, ho: "Co", khotho: "Co", hutthuoc: "Co hut thuoc" },
  } as unknown as Prediction;
  const image = resultInsight(base)!;
  expect(image.comment).toBe(
    "Khả năng mắc bụi phổi silic ước tính từ phim X-quang và thông tin lâm sàng là 31%.",
  );
  expect(image.advice[0]).toContain("để bác sĩ đọc phim");
  expect(image.advice[1]).toContain("Bạn có ghi nhận ho và khó thở");
  expect(image.advice[2]).toContain("Khám sức khỏe nghề nghiệp định kỳ");
  expect(image.advice[3]).toContain("N95/P2");
  expect(image.advice[4]).toContain("Ngừng hút thuốc");
  expect(image.advice.at(-1)).toContain("Đi khám ngay");
  const clinical = resultInsight({
    ...base,
    coAnh: false,
    xacSuat: 0.14,
    lamSang: {},
  } as Prediction)!;
  expect(clinical.comment).toBe(
    "Khả năng mắc bụi phổi silic ước tính là 14%. Kết quả này chỉ dựa trên thông tin lâm sàng nên chưa phản ánh tình trạng phim phổi.",
  );
  expect(clinical.advice[0]).toContain("chụp X-quang ngực thẳng");
  expect(clinical.advice).toHaveLength(4);
  const all = [image, clinical].flatMap((item) => [item.comment, ...item.advice]).join(" ");
  for (const word of ["ngưỡng", "mô hình", "fold", "nguy cơ"]) expect(all).not.toContain(word);
  expect(resultInsight({ ...base, status: "FAILED" } as Prediction)).toBeNull();
});

test("result details: recorded factors, previous screening and change in points", () => {
  const make = (id: string, examDate: string, xacSuat: number | null, status = "SUCCESS") =>
    ({
      id,
      user: { id: "u1", code: null, fullName: "" },
      examDate,
      createdAt: `${examDate}T08:00:00Z`,
      status,
      xacSuat,
      coAnh: true,
      lamSang: { tuoinghe: 12, ho: "Co", khotho: "Co", hutthuoc: "Co hut thuoc" },
    }) as unknown as Prediction;
  const current = make("c", "2026-06-01", 0.31);
  expect(recordedFactsLine(current)).toBe("Tuổi nghề 12 năm · ho, khó thở · đang hút thuốc");
  expect(recordedFactsLine({ ...current, lamSang: {} })).toBeNull();
  const list = [
    current,
    make("later", "2026-07-01", 0.2),
    make("failed", "2026-05-20", null, "FAILED"),
    make("prev", "2026-05-01", 0.26),
    make("old", "2026-01-01", 0.1),
    { ...make("other", "2026-05-25", 0.5), user: { id: "u2", code: null, fullName: "" } },
  ];
  expect(previousSuccess(list, current)?.id).toBe("prev");
  expect(previousSuccess([current], current)).toBeNull();
  expect(pointsBetween(0.31, 0.26)).toBe(5);
  expect(changeLabel(5)).toBe("Tăng 5 điểm %");
  expect(changeLabel(-3)).toBe("Giảm 3 điểm %");
  expect(changeLabel(0)).toBe("Không đổi");
  const brief = resultBrief(current)!;
  expect(brief.advice).toHaveLength(2);
  for (const word of ["ngưỡng", "mô hình", "nguy cơ"]) expect(brief.comment).not.toContain(word);
});

test("number fields only keep digits and one decimal separator; ranges are checked", () => {
  expect(sanitizeNumberInput("12a,5.3kg")).toBe("12,53");
  expect(sanitizeNumberInput(",5")).toBe("5");
  expect(sanitizeNumberInput("-3")).toBe("3");
  const errors = validateClinicalDraft({
    ...emptyClinicalDraft(),
    tinh: "Phu Yen",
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
    tieuSu: {
      tinh: "Thai Nguyen",
      cviec: "Thợ mài đá",
      tuoinghe: 12.5,
      hutthuoc: "Khong hut thuoc",
    },
  } as User;
  const draft = { ...emptyClinicalDraft(), ...profileTieuSuDraft(user) };
  expect(draft).toMatchObject({
    gioitinh: "Nu",
    namsinh: "1980",
    tinh: "Thai Nguyen",
    cviec: "Thợ mài đá",
    tuoinghe: "12,5",
  });
  expect(provinceLabel(draft)).toBe("Thái Nguyên");
  // In the profile nothing is required: an empty province is not an error there (it is when screening).
  expect(validateTieuSuDraft(emptyClinicalDraft())).toEqual({});
  expect(validateClinicalDraft(emptyClinicalDraft())).toHaveProperty("tinh");
  expect(tieuSuChanges(user, draft)).toEqual([]);
  // Same number written differently is not a change; a new value and a cleared one are.
  let edited = setClinicalValue(draft, "tuoinghe", "12,50");
  edited = setClinicalValue(edited, "pxuong", "Nghiền sàng");
  edited = setClinicalValue(edited, "cviec", "");
  edited = setClinicalValue(edited, "tinh", "Dong Nai");
  edited = setClinicalValue(edited, "fvctt", "3,8"); // not tiểu sử
  edited = setClinicalValue(edited, "namsinh", "1999"); // never offered: comes from the birth date
  expect(tieuSuChanges(user, edited)).toEqual([
    { key: "tinh", label: "Tỉnh nơi làm việc", saved: "Thái Nguyên", current: "Đồng Nai" },
    { key: "cviec", label: "Công việc hiện tại", saved: "Thợ mài đá", current: "-" },
    { key: "pxuong", label: "Phân xưởng / bộ phận", saved: "-", current: "Nghiền sàng" },
  ]);
  expect(profileWithTieuSu(user, setClinicalValue(edited, "gioitinh", "Nam"))).toEqual({
    name: "Người Thử",
    email: "a@example.com",
    phone: "",
    birthDate: "1980-05-06",
    gender: "male",
    tieuSu: {
      tinh: "Dong Nai",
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

test("history table: chance or “Lỗi”, with / without X-ray", () => {
  const base = { id: "h", examDate: "2026-06-01", lamSang: {} } as unknown as Prediction;
  const ok = {
    ...base,
    status: "SUCCESS",
    xacSuat: 0.27,
    image: { id: "i" },
  } as unknown as Prediction;
  const failed = { ...base, status: "FAILED", xacSuat: null, image: null } as unknown as Prediction;
  expect(shortResult(ok)).toMatch(/^27\s?%$/);
  expect(shortResult(failed)).toBe("Lỗi");
  expect(FILM_LABELS[filmKey(ok)]).toBe("Có phim");
  expect(FILM_LABELS[filmKey(failed)]).toBe("Không phim");
});
