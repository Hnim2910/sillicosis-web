// Clinical fields of the PG model. Keys and option codes are exactly the column names and the unaccented levels the
// model learned (silicosis-backend/predict/ml/pg/MO_TA_API.md section 4, kinds as in predict/app/pg.py PGSchema);
// only the labels carry diacritics. Columns the model computes itself (bmi, fev1_fvc, *_lv) are never fields.
// Where the raw data has the same answer twice (quoted twin, other letter case), only one code is offered: the most
// frequent one. The level order of the PG spec is the training-row frequency order (pag_lib.ClinEncoder keeps
// value_counts() levels with >= 20 rows), so "most frequent" = first in every fold of mo_hinh_PG_web/fold*/.

/** `so` = number, `chu` = free text, `muc` = one of `options` (code sent as is). */
export type ClinicalKind = "so" | "chu" | "muc";

export interface ClinicalOption {
  code: string;
  label: string;
}

export interface ClinicalField {
  key: string;
  label: string;
  kind: ClinicalKind;
  options?: ClinicalOption[];
  unit?: string;
  hint?: string;
  /** Follow-up question: shown (and sent) only when `parent` has the value `when`. */
  parent?: { key: string; when: string };
  /** Must be filled before sending (only `tinh`: the backend rejects a screening without it). */
  required?: boolean;
  /** Always starts a new row of the grid (e.g. the first zone of a lung sign). */
  rowStart?: boolean;
  /** Accepted range of a number field (inclusive); a value outside it is rejected by the form. */
  min?: number;
  max?: number;
  /** Example value shown as the input's placeholder. */
  placeholder?: string;
  /** Width on the form's 12-column grid (default 4 = three fields per row, 6 for free text). */
  span?: 2 | 3 | 4 | 6 | 8 | 12;
}

export interface ClinicalGroup {
  title: string;
  /** One line under the group title (e.g. what "lý thuyết" means). */
  description?: string;
  /** A main question whose follow-ups are shown starts its own row, with the follow-ups beside it. */
  rowPerQuestion?: boolean;
  /** Closed by default behind a "Mở" button; opens by itself when one of its fields has a value or an error. */
  collapsible?: boolean;
  fields: ClinicalField[];
}

const opt = (...pairs: [string, string][]): ClinicalOption[] =>
  pairs.map(([code, label]) => ({ code, label }));

const CO_KHONG = opt(["Co", "Có"], ["Khong", "Không"]);
const THOI_DIEM = opt(
  ["Ban ngay", "Ban ngày"],
  ["Ban dem", "Ban đêm"],
  ["Ca ngay va dem", "Cả ngày và đêm"],
);
const TAN_SUAT_BAO_HO = opt(
  ["Rat thuong xuyen", "Rất thường xuyên"],
  ["Thuong xuyen", "Thường xuyên"],
  ["Thinh thoang", "Thỉnh thoảng"],
  ["Hiem khi", "Hiếm khi"],
  ["Khong su dung", "Không sử dụng"],
);
/** Zone columns the model only learned as "recorded / empty" (kind chu): any text counts, "Co" is sent. */
const CO_GHI = opt(["Co", "Có ghi nhận"]);
const CHI_KHONG = opt(["Khong", "Không"]);

const yes = (key: string) => ({ key, when: "Co" });
const num = (key: string, label: string, unit?: string, hint?: string): ClinicalField => ({
  key,
  label,
  kind: "so",
  unit,
  hint,
});
const text = (key: string, label: string, hint?: string): ClinicalField => ({
  key,
  label,
  kind: "chu",
  hint,
});
const pick = (key: string, label: string, options: ClinicalOption[]): ClinicalField => ({
  key,
  label,
  kind: "muc",
  options,
});
const follow = (field: ClinicalField, parent: { key: string; when: string }): ClinicalField => ({
  ...field,
  parent,
});

/** Six zone fields of one lung sign (`rungt1`…`rungt6`), one row. What zones 1–6 are anatomically is not known
 *  yet (needs the original exam sheet); vtam1 and vtam4 only have the level "Khong" in the training data. */
const zones = (prefix: string, sign: string): ClinicalField[] =>
  [1, 2, 3, 4, 5, 6].map((zone) => ({
    key: `${prefix}${zone}`,
    label: `${sign} – vùng ${zone}`,
    kind: "muc",
    options: prefix === "vtam" && (zone === 1 || zone === 4) ? CHI_KHONG : CO_GHI,
    rowStart: zone === 1,
    span: 2,
  }));

/** Group of the regional lung exam; collapsed by default. To show it to doctors only, filter it out of
 *  VISIT_GROUPS for other roles in ClinicalFields. */
export const DOCTOR_GROUP = "Khám lâm sàng (dành cho bác sĩ)";

/** The 5 provinces of the training data (the backend accepts only these codes). */
export const PROVINCES = opt(
  ["Binh Dinh", "Bình Định"],
  ["Dong Nai", "Đồng Nai"],
  ["Hai Duong", "Hải Dương"],
  ["Phu Yen", "Phú Yên"],
  ["Thai Nguyen", "Thái Nguyên"],
);

export const CLINICAL_GROUPS: ClinicalGroup[] = [
  // "Hành chính": the province is stored in tieuSu; gender and birth year come from the account columns.
  {
    title: "Hành chính",
    fields: [
      { ...pick("tinh", "Tỉnh nơi làm việc", PROVINCES), required: true },
      pick("gioitinh", "Giới tính", opt(["Nam", "Nam"], ["Nu", "Nữ"])),
      num("namsinh", "Năm sinh"),
    ],
  },
  // Same keys as TieuSu.java (saved in the profile): add a field here only together with the backend.
  {
    title: "Nghề nghiệp & phơi nhiễm",
    fields: [
      text("cviec", "Công việc hiện tại"),
      text("pxuong", "Phân xưởng / bộ phận"),
      num("tuoinghe", "Tuổi nghề", "năm"),
      num("nampx", "Số năm làm ở phân xưởng hiện tại", "năm"),
      pick("cv5nam", "Có làm công việc khác trong 5 năm gần đây", CO_KHONG),
      text("cviec1", "Công việc trước đây 1"),
      num("tgian1", "Thời gian làm công việc 1", "năm"),
      text("cviec2", "Công việc trước đây 2"),
      num("tgian2", "Thời gian làm công việc 2", "năm"),
    ],
  },
  // Same keys as TieuSu.java. benhhh/tsnoi/tsngoai are stored as text there, so the codes below save as they are.
  {
    title: "Hút thuốc & tiền sử",
    fields: [
      pick(
        "hutthuoc",
        "Hút thuốc",
        opt(["Co hut thuoc", "Có hút thuốc"], ["Khong hut thuoc", "Không hút thuốc"]),
      ),
      follow(num("slthuoc", "Số lượng thuốc hút"), {
        key: "hutthuoc",
        when: "Co hut thuoc",
      }),
      pick("tiensuhh", "Tiền sử bệnh hô hấp", CO_KHONG),
      follow(
        pick(
          "benhhh",
          "Bệnh hô hấp đã mắc",
          // Without "viem hong" (same as "VIEM HONG", other letter case).
          opt(
            ["VIEM HONG", "Viêm họng"],
            ["VIEM HONG MAN", "Viêm họng mạn"],
            ["VIEM MUI DI UNG", "Viêm mũi dị ứng"],
          ),
        ),
        yes("tiensuhh"),
      ),
      pick(
        "tsnoi",
        "Tiền sử bệnh nội khoa",
        // Without "VIEM DD" and "viem DD" (same as "viem da day").
        opt(
          ["KHONG", "Không"],
          ["THA", "Tăng huyết áp"],
          ["viem da day", "Viêm dạ dày"],
          ["DA DAY", "Bệnh dạ dày"],
          ["viem hong man tinh", "Viêm họng mạn tính"],
        ),
      ),
      pick(
        "tsngoai",
        "Tiền sử bệnh ngoại khoa",
        // "MO RT" (1st level in every fold) rather than "mo ruot thua" (only in fold 1).
        opt(["KHONG", "Không"], ["MO RT", "Mổ ruột thừa"], ["mo de", "Mổ đẻ"]),
      ),
    ],
  },
  // Model inputs that are tiểu sử by nature but not yet in TieuSu.java: asked at every visit until the profile
  // can store them.
  {
    title: "Hôn nhân, việc làm & bảo hộ lao động",
    description: "Tần suất dùng đồ bảo hộ trong lúc làm việc.",
    fields: [
      pick(
        "A6",
        "Tình trạng hôn nhân",
        opt(
          ["Da ket hon va dang chung song", "Đã kết hôn và đang chung sống"],
          ["Chua ket hon", "Chưa kết hôn"],
          ["Li than", "Li thân"],
          ["Li di", "Li dị"],
          ["Goa", "Góa"],
        ),
      ),
      pick(
        "A7",
        "Ngành sản xuất",
        // The quoted code (2nd–3rd level in every fold) rather than the unquoted twin (6th).
        opt(
          ['"Khai thac, che tac da"', "Khai thác, chế tác đá"],
          ["Khai thac da Granit", "Khai thác đá granit"],
          ["Khai thac/che bien quang", "Khai thác / chế biến quặng"],
          ["VLXD", "Vật liệu xây dựng"],
          ["Luyen kim", "Luyện kim"],
          ["SX gom/su/thuy tinh", "Sản xuất gốm / sứ / thủy tinh"],
          ["Khac", "Khác"],
        ),
      ),
      pick(
        "A10",
        "Hình thức làm việc",
        opt(
          ["Hop dong toan thoi gian", "Hợp đồng toàn thời gian"],
          ["Hop dong ban thoi gian", "Hợp đồng bán thời gian"],
          ["Vien chuc", "Viên chức"],
          ["Khac", "Khác"],
        ),
      ),
      pick(
        "A11",
        "Loại hợp đồng",
        opt(
          ["Hop dong dai han", "Hợp đồng dài hạn"],
          ["Hop dong ngan han", "Hợp đồng ngắn hạn"],
          ["Khong ky hop dong", "Không ký hợp đồng"],
          ["Vien chuc", "Viên chức"],
          ["Khac", "Khác"],
        ),
      ),
      // A9a / A9b are not asked: in the survey data they repeat tuoinghe / nampx (see COPIED_FIELDS).
      // A12 is hidden (sent as not recorded) until its question text is known from the original survey form.
      pick("F4mu", "Đội mũ bảo hộ", TAN_SUAT_BAO_HO),
      pick("F4KhauTrang", "Đeo khẩu trang", TAN_SUAT_BAO_HO),
      pick("F4Kinh", "Đeo kính bảo hộ", TAN_SUAT_BAO_HO),
      pick("F4gang", "Đeo găng tay", TAN_SUAT_BAO_HO),
      pick("F4ung", "Đi ủng", TAN_SUAT_BAO_HO),
      // "Hiem khi" never occurs for this column in the training data.
      pick(
        "F4BHLD",
        "Mặc quần áo bảo hộ lao động",
        TAN_SUAT_BAO_HO.filter((option) => option.code !== "Hiem khi"),
      ),
    ],
  },
  {
    title: "Thể trạng & sinh hiệu",
    fields: [
      num("cao", "Chiều cao", "cm"),
      num("can", "Cân nặng", "kg"),
      num("hatd", "Huyết áp tối đa (tâm thu)", "mmHg"),
      num("hatt", "Huyết áp tối thiểu (tâm trương)", "mmHg"),
      num("mach", "Mạch", "lần/phút"),
      // A number for the model; the code "1"–"4" is read as a number by the backend.
      pick(
        "theluc",
        "Phân loại thể lực",
        opt(["1", "Loại 1"], ["2", "Loại 2"], ["3", "Loại 3"], ["4", "Loại 4"]),
      ),
    ],
  },
  {
    // Same name as the PG group (symptoms, plus bnn); the other tiền sử fields are in tiểu sử above.
    title: "Triệu chứng & tiền sử",
    rowPerQuestion: true,
    fields: [
      pick("ho", "Ho", CO_KHONG),
      follow(pick("tdho", "Thời điểm ho", THOI_DIEM), yes("ho")),
      follow(
        pick(
          "tsho",
          "Tần suất ho",
          opt(["Tung con", "Từng cơn"], ["Lien tuc", "Liên tục"], ["Khac", "Khác"]),
        ),
        yes("ho"),
      ),
      // Without "THINH THOANG" and "thi thoang" (same answer).
      follow(pick("n1", "Ghi chú khác về ho", opt(["thinh thoang", "Thỉnh thoảng"])), yes("ho")),
      pick("khacdom", "Khạc đờm", CO_KHONG),
      follow(
        pick("loaidom", "Loại đờm", opt(["Dom nhay", "Đờm nhầy"], ["Dom mu", "Đờm mủ"])),
        yes("khacdom"),
      ),
      follow(pick("tdkhacdo", "Thời điểm khạc đờm", THOI_DIEM), yes("khacdom")),
      pick("khotho", "Khó thở", CO_KHONG),
      follow(
        pick(
          "mdkhotho",
          "Mức độ khó thở",
          // The quoted code (3rd level in every fold) rather than the unquoted twin (4th, absent from 2 folds).
          opt(
            ["Kho tho khi gang suc", "Khó thở khi gắng sức"],
            ["Kho tho khi lam viec nhe", "Khó thở khi làm việc nhẹ"],
            ['"Kho tho thuong xuyen, ca khi nghi ngoi"', "Khó thở thường xuyên, cả khi nghỉ ngơi"],
            ["Kho tho tung con", "Khó thở từng cơn"],
          ),
        ),
        yes("khotho"),
      ),
      follow(pick("tdkhotho", "Thời điểm khó thở", THOI_DIEM), yes("khotho")),
      pick("daunguc", "Đau ngực", CO_KHONG),
      follow(
        pick(
          "vitridau",
          "Vị trí đau",
          opt(
            ["Nguc phai", "Ngực phải"],
            ["Nguc trai", "Ngực trái"],
            ["Hai ben nguc", "Hai bên ngực"],
            ["Dau sau xuong uc", "Đau sau xương ức"],
          ),
        ),
        yes("daunguc"),
      ),
      follow(pick("daulan", "Đau lan", CO_KHONG), yes("daunguc")),
      follow(
        pick(
          "tcdau",
          "Tính chất đau",
          opt(
            ["Nhu dao dam", "Như dao đâm"],
            ["Xiet chat", "Xiết chặt"],
            ["De ep", "Đè ép"],
            ["Khac", "Khác"],
          ),
        ),
        yes("daunguc"),
      ),
      follow(pick("n2", "Ghi chú khác về tính chất đau", opt(["nhoi", "Nhói"])), yes("daunguc")),
      follow(num("tgdau", "Thời gian đau"), yes("daunguc")),
      follow(
        pick(
          "ytodau",
          "Yếu tố gây đau",
          opt(
            ["Khi gang suc", "Khi gắng sức"],
            ["Khi nghi ngoi", "Khi nghỉ ngơi"],
            ["Khac", "Khác"],
          ),
        ),
        yes("daunguc"),
      ),
      follow(
        pick("n3", "Ghi chú khác về yếu tố gây đau", opt(["TU NHIEN", "Tự nhiên"])),
        yes("daunguc"),
      ),
      follow(
        pick(
          "ytotang",
          "Yếu tố làm đau tăng / giảm",
          // "NGHI NGOI" kept apart: not certain it means the same as "nghi ngoi do dau".
          opt(
            ["met moi dau tang", "Mệt mỏi thì đau tăng"],
            ["nghi ngoi do dau", "Nghỉ ngơi thì đỡ đau"],
            ["NGHI NGOI", "Nghỉ ngơi (ghi tắt)"],
            ["khong", "Không"],
          ),
        ),
        yes("daunguc"),
      ),
      pick("chaymui", "Chảy mũi", CO_KHONG),
      pick("khan", "Khàn tiếng", CO_KHONG),
      pick("khokhe", "Khò khè", CO_KHONG),
      text("dhkhac", "Dấu hiệu khác"),
      pick("metmoi", "Mệt mỏi", CO_KHONG),
      pick("sutcan", "Sụt cân", CO_KHONG),
      follow(num("socansut", "Số cân sụt", "kg"), yes("sutcan")),
      follow(num("tgsut", "Thời gian sụt cân"), yes("sutcan")),
      // A number for the model (1 = yes, 0 = no).
      {
        ...pick("bnn", "Có tiền sử / ghi nhận bệnh nghề nghiệp", opt(["1", "Có"], ["0", "Không"])),
        rowStart: true,
      },
    ],
  },
  {
    title: "Chức năng hô hấp",
    description:
      "FVC: dung tích sống gắng sức; FEV1: thể tích thở ra trong giây đầu. Nhập giá trị đo được; tỉ số FEV1/FVC do hệ thống tự tính.",
    fields: [
      num("fvctt", "FVC thực tế (đo được)", "lít"),
      num("fev1tt", "FEV1 thực tế (đo được)", "lít"),
    ],
  },
  {
    title: DOCTOR_GROUP,
    description: "Không bắt buộc. Các lựa chọn và vùng 1–6 theo phiếu khám gốc.",
    rowPerQuestion: true,
    collapsible: true,
    fields: [
      pick("longnguc", "Lồng ngực", opt(["Can doi", "Cân đối"])),
      pick(
        "khoangls",
        "Khoang liên sườn",
        opt(["Binh thuong", "Bình thường"], ["Gian rong", "Giãn rộng"]),
      ),
      pick("rungthan", "Rung thanh", opt(["Binh thuong", "Bình thường"])),
      ...zones("rungt", "Rung thanh tăng"),
      ...zones("rungg", "Rung thanh giảm"),
      { ...pick("go", "Gõ", opt(["Binh thuong", "Bình thường"])), rowStart: true },
      ...zones("goduc", "Gõ đục"),
      {
        ...pick(
          "riraopn",
          "Rì rào phế nang",
          opt(["Binh thuong", "Bình thường"], ["Giam", "Giảm"]),
        ),
        rowStart: true,
      },
      pick("ran", "Ran", CO_KHONG),
      follow(pick("ranam", "Ran ẩm", opt(["Co", "Có"])), yes("ran")),
      // The training data only has "Khong" for these three.
      follow(pick("ranno", "Ran nổ", CHI_KHONG), yes("ran")),
      follow(pick("ranrit", "Ran rít", CHI_KHONG), yes("ran")),
      follow(pick("ranngay", "Ran ngáy", CHI_KHONG), yes("ran")),
      ...zones("vtam", "Ran ẩm"),
      ...zones("vtno", "Ran nổ"),
      ...zones("vtrit", "Ran rít"),
      ...zones("vtngay", "Ran ngáy"),
    ],
  },
];

/** Plausible ranges for the number fields (proposed by the web team, to be confirmed by the ML team). Values outside
 *  them are almost certainly typing mistakes; the model itself accepts any number. */
const RANGES: Record<string, [number, number]> = {
  namsinh: [1900, new Date().getFullYear()],
  tuoinghe: [0, 70],
  nampx: [0, 70],
  tgian1: [0, 70],
  tgian2: [0, 70],
  cao: [100, 220],
  can: [25, 200],
  hatd: [60, 260],
  hatt: [30, 160],
  mach: [30, 200],
  slthuoc: [0, 1000],
  tgdau: [0, 1000],
  socansut: [0, 100],
  tgsut: [0, 1000],
  fvctt: [0.1, 10],
  fev1tt: [0.1, 10],
};
/** Example values (fake) shown as placeholders. */
const EXAMPLES: Record<string, string> = {
  namsinh: "1980",
  cviec: "Công nhân nghiền đá",
  pxuong: "Phân xưởng nghiền sàng",
  tuoinghe: "12",
  nampx: "5",
  cviec1: "Thợ khoan đá",
  tgian1: "3",
  cviec2: "Công nhân xây dựng",
  tgian2: "2",
  slthuoc: "10",
  cao: "165",
  can: "60",
  hatd: "120",
  hatt: "80",
  mach: "76",
  tgdau: "2",
  dhkhac: "Đau họng, sốt nhẹ",
  socansut: "3",
  tgsut: "2",
  fvctt: "3,8",
  fev1tt: "3,1",
};

/** Grid widths that differ from the default (4, or 6 for free text; 2 for a zone). Chosen so rows line up. */
const SPANS: Record<string, ClinicalField["span"]> = {
  cviec1: 8,
  cviec2: 8,
  dhkhac: 12,
  bnn: 6,
};

for (const group of CLINICAL_GROUPS)
  for (const field of group.fields) {
    if (RANGES[field.key]) [field.min, field.max] = RANGES[field.key];
    field.placeholder = EXAMPLES[field.key] ? `VD: ${EXAMPLES[field.key]}` : undefined;
    field.span = SPANS[field.key] ?? field.span ?? (field.kind === "chu" ? 6 : 4);
  }

export const CLINICAL_FIELDS: ClinicalField[] = CLINICAL_GROUPS.flatMap((group) => group.fields);

export const CLINICAL_FIELD_BY_KEY: Record<string, ClinicalField> = Object.fromEntries(
  CLINICAL_FIELDS.map((field) => [field.key, field]),
);

/**
 * Columns the predictor takes that the form does not ask, copied from another field when sending: in the survey
 * data A9a equals tuoinghe in 99.8% of rows and A9b equals nampx in all of them.
 */
export const COPIED_FIELDS: Record<string, string> = { A9a: "tuoinghe", A9b: "nampx" };

/** Same limit as the backend and the predict service. */
export const CLINICAL_MAX_TEXT = 500;

export const CLINICAL_GROUP_BY_TITLE: Record<string, ClinicalGroup> = Object.fromEntries(
  CLINICAL_GROUPS.map((group) => [group.title, group]),
);

/** "Tiểu sử": what stays the same from one visit to the next. Saved in the profile (users.tieu_su, except gender and
 *  birth year which come from users.gender / users.birth_date) and pre-filled in every new screening. */
export const TIEU_SU_GROUPS = ["Hành chính", "Nghề nghiệp & phơi nhiễm", "Hút thuốc & tiền sử"];

/** Keys stored in the profile's tieuSu (same list as TieuSu.java in the backend): the province, then the
 *  occupation and history groups. Gender and birth year come from the account columns, not from tieuSu. */
export const TIEU_SU_KEYS = [
  "tinh",
  ...["Nghề nghiệp & phơi nhiễm", "Hút thuốc & tiền sử"].flatMap((title) =>
    CLINICAL_GROUP_BY_TITLE[title].fields.map((field) => field.key),
  ),
];

/** The other groups: asked at every visit. */
export const VISIT_GROUPS = CLINICAL_GROUPS.map((group) => group.title).filter(
  (title) => !TIEU_SU_GROUPS.includes(title),
);
