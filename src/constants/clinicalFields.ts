// Clinical fields of the PG-noctx model (no province). Keys are the model's column names (GET /schema of
// silicosis-backend/predict). Choices follow the "Value Labels" tab of Dataset1_DTA_Codebook.xlsx: every label, in the
// codebook's order, sent as the unaccented label of the raw data; only the shown labels carry diacritics. Labels too
// rare for the model to learn as their own level (e.g. "Dom mau") are read by the model as "recorded but not
// recognised", as in training; the backend accepts them (ClinicalValidator.CODEBOOK). Where the model learned the same
// label twice (quoted twin), the code is the twin present in every fold. Columns without value labels in the codebook
// (benhhh, tsnoi, tsngoai, n1-n3, ytotang, theluc) keep the model's levels. Columns the model computes itself (bmi,
// fev1_fvc, *_lv) are never fields.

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
  /** Must be answered before sending a screening (main symptoms and smoking: the model never saw them empty).
   *  Never required in the profile. */
  required?: boolean;
  /** Free-text box for a column the model learned as levels (`muc` only): shown as a plain text input; typed text
   *  matching one of `options` (ignoring accents and case) is sent as its code, anything else as typed. The model
   *  reads unknown text as "recorded but not recognised" and the backend accepts it for these columns. */
  open?: boolean;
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
  /** A main question whose follow-ups are shown starts its own row, with the follow-ups beside it. */
  rowPerQuestion?: boolean;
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
/** Physical fitness class at the health check (Bộ Y tế), sent as the number 1–5. Labels to be confirmed by the ML
 *  team: the codebook only has the numbers. */
const THE_LUC = opt(
  ["1", "Loại I – Rất khỏe"],
  ["2", "Loại II – Khỏe"],
  ["3", "Loại III – Trung bình"],
  ["4", "Loại IV – Yếu"],
  ["5", "Loại V – Rất yếu"],
);
/** Codebook "Khác" answer. */
const KHAC: [string, string] = ["Khac", "Khác"];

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
const must = (field: ClinicalField): ClinicalField => ({ ...field, required: true });
const open = (field: ClinicalField): ClinicalField => ({ ...field, open: true });
/** "Ghi rõ" box of an answer "Khác". */
const other = (key: string) => ({ key, when: "Khac" });

/** Six zone fields of one lung sign (`rungt1`…`rungt6`), one row, answered Có / Không (codebook label set b; the
 *  raw data has both answers). What zones 1–6 are anatomically is not known yet (needs the original exam sheet). */
const zones = (prefix: string, sign: string): ClinicalField[] =>
  [1, 2, 3, 4, 5, 6].map((zone) => ({
    key: `${prefix}${zone}`,
    label: `${sign} – vùng ${zone}`,
    kind: "muc",
    options: CO_KHONG,
    rowStart: zone === 1,
    span: 2,
  }));

/** Group of the regional lung exam. To show it to doctors only, filter it out of VISIT_GROUPS for other roles in
 *  ClinicalFields. */
export const DOCTOR_GROUP = "Khám lâm sàng";

export const CLINICAL_GROUPS: ClinicalGroup[] = [
  // "Hành chính": gender and birth year come from the account columns, read-only in the form (no province: the
  // model does not use it).
  {
    title: "Hành chính",
    fields: [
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
      pick("cv5nam", "Có đổi công việc trong 5 năm gần đây", CO_KHONG),
      // Only asked after "Có": in the survey data exactly the people who answered "Có" have cviec1.
      follow(text("cviec1", "Công việc trước đây 1"), yes("cv5nam")),
      follow(num("tgian1", "Thời gian làm công việc 1", "năm"), yes("cv5nam")),
      follow(text("cviec2", "Công việc trước đây 2"), yes("cv5nam")),
      follow(num("tgian2", "Thời gian làm công việc 2", "năm"), yes("cv5nam")),
    ],
  },
  // Same keys as TieuSu.java. benhhh/tsnoi/tsngoai are stored as text there, so the codes below save as they are.
  {
    title: "Hút thuốc & tiền sử",
    fields: [
      must(
        pick(
          "hutthuoc",
          "Hút thuốc",
          opt(["Co hut thuoc", "Có hút thuốc"], ["Khong hut thuoc", "Không hút thuốc"]),
        ),
      ),
      // Unit to be confirmed by the ML team (the codebook does not say; data 0,1–60).
      follow(num("slthuoc", "Số điếu thuốc hút mỗi ngày", "điếu/ngày"), {
        key: "hutthuoc",
        when: "Co hut thuoc",
      }),
      pick("tiensuhh", "Tiền sử bệnh hô hấp", CO_KHONG),
      follow(
        open(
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
        ),
        yes("tiensuhh"),
      ),
      open(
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
      ),
      open(
        pick(
          "tsngoai",
          "Tiền sử bệnh ngoại khoa",
          // "MO RT" (1st level in every fold) rather than "mo ruot thua" (only in fold 1).
          opt(["KHONG", "Không"], ["MO RT", "Mổ ruột thừa"], ["mo de", "Mổ đẻ"]),
        ),
      ),
    ],
  },
  // Model inputs that are tiểu sử by nature but not yet in TieuSu.java: asked at every visit until the profile
  // can store them.
  {
    title: "Hôn nhân, việc làm & bảo hộ lao động",
    fields: [
      pick(
        "A6",
        "Tình trạng hôn nhân",
        opt(
          ["Chua ket hon", "Chưa kết hôn"],
          ["Da ket hon va dang chung song", "Đã kết hôn và đang chung sống"],
          ["Li than", "Li thân"],
          ["Goa", "Góa"],
          ["Li di", "Li dị"],
          KHAC,
        ),
      ),
      pick(
        "A7",
        "Ngành sản xuất",
        // The quoted code (in every fold) rather than the unquoted twin (not in every fold).
        opt(
          ["VLXD", "Vật liệu xây dựng"],
          ["Khai thac/che bien quang", "Khai thác / chế biến quặng"],
          ['"Khai thac, che tac da"', "Khai thác, chế tác đá"],
          ["Luyen kim", "Luyện kim"],
          ["SX gom/su/thuy tinh", "Sản xuất gốm / sứ / thủy tinh"],
          ["Khai thac da Granit", "Khai thác đá granit"],
          KHAC,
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
          ["Hop dong ngan han", "Hợp đồng ngắn hạn"],
          ["Hop dong dai han", "Hợp đồng dài hạn"],
          ["Khong ky hop dong", "Không ký hợp đồng"],
          ["Vien chuc", "Viên chức"],
          ["Khac", "Khác"],
        ),
      ),
      // A9a / A9b are not asked: in the survey data they repeat tuoinghe / nampx (see COPIED_FIELDS).
      // A12 is hidden (sent as not recorded) until its question text is known from the original survey form.
      pick("F4mu", "Mức độ đội mũ bảo hộ khi làm việc", TAN_SUAT_BAO_HO),
      pick("F4KhauTrang", "Mức độ đeo khẩu trang khi làm việc", TAN_SUAT_BAO_HO),
      pick("F4Kinh", "Mức độ đeo kính bảo hộ khi làm việc", TAN_SUAT_BAO_HO),
      pick("F4gang", "Mức độ đeo găng tay khi làm việc", TAN_SUAT_BAO_HO),
      pick("F4ung", "Mức độ đi ủng khi làm việc", TAN_SUAT_BAO_HO),
      pick("F4BHLD", "Mức độ mặc quần áo bảo hộ lao động khi làm việc", TAN_SUAT_BAO_HO),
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
      // A number for the model; the code "1"–"5" is read as a number by the backend.
      pick("theluc", "Phân loại thể lực", THE_LUC),
    ],
  },
  {
    // Same name as the PG group (symptoms, plus bnn); the other tiền sử fields are in tiểu sử above.
    title: "Triệu chứng & tiền sử",
    rowPerQuestion: true,
    fields: [
      must(pick("ho", "Ho", CO_KHONG)),
      follow(pick("tdho", "Thời điểm ho", THOI_DIEM), yes("ho")),
      follow(
        pick("tsho", "Tần suất ho", opt(["Lien tuc", "Liên tục"], ["Tung con", "Từng cơn"], KHAC)),
        yes("ho"),
      ),
      // n1 / n2 / n3: the "ghi rõ" box of the answer "Khác" (rows with a value = rows answering "Khác").
      // Without "THINH THOANG" and "thi thoang" (same answer).
      follow(
        open(pick("n1", "Ghi rõ tần suất ho khác", opt(["thinh thoang", "Thỉnh thoảng"]))),
        other("tsho"),
      ),
      must(pick("khacdom", "Khạc đờm", CO_KHONG)),
      follow(
        pick(
          "loaidom",
          "Loại đờm",
          opt(
            ["Dom nhay", "Đờm nhầy"],
            ["Dom mu", "Đờm mủ"],
            ["Dom mau", "Đờm máu"],
            ["Dom ba dau", "Đờm bã đậu"],
          ),
        ),
        yes("khacdom"),
      ),
      follow(pick("tdkhacdo", "Thời điểm khạc đờm", THOI_DIEM), yes("khacdom")),
      must(pick("khotho", "Khó thở", CO_KHONG)),
      follow(
        pick(
          "mdkhotho",
          "Mức độ khó thở",
          // The quoted code (in every fold) rather than the unquoted twin (absent from 2 folds).
          opt(
            ["Kho tho tung con", "Khó thở từng cơn"],
            ["Kho tho khi gang suc", "Khó thở khi gắng sức"],
            ["Kho tho khi lam viec nhe", "Khó thở khi làm việc nhẹ"],
            ['"Kho tho thuong xuyen, ca khi nghi ngoi"', "Khó thở thường xuyên, cả khi nghỉ ngơi"],
          ),
        ),
        yes("khotho"),
      ),
      follow(pick("tdkhotho", "Thời điểm khó thở", THOI_DIEM), yes("khotho")),
      must(pick("daunguc", "Đau ngực", CO_KHONG)),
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
          opt(["De ep", "Đè ép"], ["Xiet chat", "Xiết chặt"], ["Nhu dao dam", "Như dao đâm"], KHAC),
        ),
        yes("daunguc"),
      ),
      follow(
        open(pick("n2", "Ghi rõ tính chất đau khác", opt(["nhoi", "Đau nhói"]))),
        other("tcdau"),
      ),
      // Unit to be confirmed by the ML team (the codebook does not say; data 0,1–60).
      follow(num("tgdau", "Thời gian mỗi cơn đau", "phút"), yes("daunguc")),
      follow(
        pick(
          "ytodau",
          "Yếu tố gây đau",
          opt(["Khi gang suc", "Khi gắng sức"], ["Khi nghi ngoi", "Khi nghỉ ngơi"], KHAC),
        ),
        yes("daunguc"),
      ),
      follow(
        open(
          pick("n3", "Ghi rõ yếu tố gây đau khác", opt(["TU NHIEN", "Tự nhiên, không rõ lý do"])),
        ),
        other("ytodau"),
      ),
      follow(
        pick(
          "ytotang",
          "Yếu tố làm đau tăng / giảm",
          // Without "NGHI NGOI" (short form of "nghi ngoi do dau").
          opt(
            ["met moi dau tang", "Mệt mỏi thì đau tăng"],
            ["nghi ngoi do dau", "Nghỉ ngơi thì đỡ đau"],
            ["khong", "Không"],
          ),
        ),
        yes("daunguc"),
      ),
      must(pick("chaymui", "Chảy mũi", CO_KHONG)),
      must(pick("khan", "Khàn tiếng", CO_KHONG)),
      must(pick("khokhe", "Khò khè", CO_KHONG)),
      text("dhkhac", "Dấu hiệu khác"),
      must(pick("metmoi", "Mệt mỏi", CO_KHONG)),
      must(pick("sutcan", "Sụt cân", CO_KHONG)),
      follow(num("socansut", "Số cân đã sụt", "kg"), yes("sutcan")),
      // Unit to be confirmed by the ML team (the codebook does not say; data 1–365).
      follow(num("tgsut", "Sụt cân trong bao lâu", "ngày"), yes("sutcan")),
      // bnn ("Có tiền sử/ghi nhận bệnh nghề nghiệp" in the codebook). A number for the model: the raw data holds
      // 1 = yes, 0 = no (codebook label set b: Có / Không).
      {
        ...pick("bnn", "Tiền sử từng mắc bệnh nghề nghiệp", opt(["1", "Có"], ["0", "Không"])),
        rowStart: true,
      },
    ],
  },
  {
    title: "Chức năng hô hấp",
    fields: [
      num("fvctt", "FVC thực tế (đo được)", "lít"),
      num("fev1tt", "FEV1 thực tế (đo được)", "lít"),
    ],
  },
  {
    title: DOCTOR_GROUP,
    rowPerQuestion: true,
    fields: [
      pick(
        "longnguc",
        "Lồng ngực",
        opt(["Can doi", "Cân đối"], ["Khong can doi", "Không cân đối"], KHAC),
      ),
      pick(
        "khoangls",
        "Khoang liên sườn",
        opt(["Binh thuong", "Bình thường"], ["Gian rong", "Giãn rộng"], ["Hep", "Hẹp"], KHAC),
      ),
      pick(
        "rungthan",
        "Rung thanh",
        opt(
          ["Binh thuong", "Bình thường"],
          ["Tang", "Tăng"],
          ["Giam", "Giảm"],
          ["Vua tang vua giam", "Vừa tăng vừa giảm"],
        ),
      ),
      ...zones("rungt", "Rung thanh tăng"),
      ...zones("rungg", "Rung thanh giảm"),
      {
        ...pick(
          "go",
          "Gõ",
          opt(
            ["Binh thuong", "Bình thường"],
            ["Go duc", "Gõ đục"],
            ["Go vang", "Gõ vang"],
            ["Ca go duc va go vang", "Cả gõ đục và gõ vang"],
          ),
        ),
        rowStart: true,
      },
      ...zones("goduc", "Gõ đục"),
      {
        ...pick(
          "riraopn",
          "Rì rào phế nang",
          opt(["Binh thuong", "Bình thường"], ["Giam", "Giảm"], KHAC),
        ),
        rowStart: true,
      },
      pick("ran", "Ran", CO_KHONG),
      follow(pick("ranam", "Ran ẩm", CO_KHONG), yes("ran")),
      follow(pick("ranno", "Ran nổ", CO_KHONG), yes("ran")),
      follow(pick("ranrit", "Ran rít", CO_KHONG), yes("ran")),
      follow(pick("ranngay", "Ran ngáy", CO_KHONG), yes("ran")),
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
  slthuoc: [0, 100],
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
  benhhh: "Viêm họng",
  tsnoi: "Tăng huyết áp",
  tsngoai: "Mổ ruột thừa",
  n1: "Thỉnh thoảng",
  n2: "Đau nhói",
  n3: "Tự nhiên, không rõ lý do",
  cao: "165",
  can: "60",
  hatd: "120",
  hatt: "80",
  mach: "76",
  tgdau: "5",
  dhkhac: "Đau họng, sốt nhẹ",
  socansut: "3",
  tgsut: "30",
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

/** Keys stored in the profile's tieuSu (same list as TieuSu.java in the backend): the occupation and history
 *  groups. Gender and birth year come from the account columns, not from tieuSu. */
export const TIEU_SU_KEYS = ["Nghề nghiệp & phơi nhiễm", "Hút thuốc & tiền sử"].flatMap((title) =>
  CLINICAL_GROUP_BY_TITLE[title].fields.map((field) => field.key),
);

/** The other groups: asked at every visit. */
export const VISIT_GROUPS = CLINICAL_GROUPS.map((group) => group.title).filter(
  (title) => !TIEU_SU_GROUPS.includes(title),
);
