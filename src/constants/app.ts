import type { Role } from "@/types/user";
import type { PredictionOutcome } from "@/types/prediction";

export const ROLE_LABELS: Record<Role, string> = {
  patient: "Bệnh nhân",
  admin: "Quản trị viên",
};
export const GENDER_LABELS = { male: "Nam", female: "Nữ", other: "Khác" };
/** The only three result labels, for screenings with and without an X-ray (team decision). Never
 *  "dương tính"/"âm tính": this is screening only. "Có nguy cơ" = PG score ≥ the threshold of its group. */
export const OUTCOME_LABELS: Record<PredictionOutcome, string> = {
  Co: "Có nguy cơ",
  Khong: "Nguy cơ thấp",
  FAILED: "Bị lỗi",
};
export const OUTCOME_TONES: Record<PredictionOutcome, "warning" | "success" | "danger"> = {
  Co: "warning",
  Khong: "success",
  FAILED: "danger",
};
/** Name of the PG score, by what it was computed from. */
export const CHANCE_LABEL = "Tỷ lệ rủi ro mắc bệnh";
export const CLINICAL_CHANCE_LABEL = "Kết quả dựa trên thông tin lâm sàng";
/** Shown on every clinical-only result. */
export const NO_IMAGE_NOTE =
  "Kết quả chỉ dựa trên thông tin lâm sàng. Nên bổ sung phim X-quang ngực thẳng để kết quả chính xác và đầy đủ hơn.";
/** Vietnamese text for PredictionResponse.errorCode (silicosis-backend/docs/api-predictions.md). */
export const PREDICTION_ERRORS: Record<string, string> = {
  PREDICT_UNAVAILABLE: "Dịch vụ phân tích đang không hoạt động. Vui lòng thử lại sau.",
  PREDICT_DISABLED: "Chức năng phân tích đang tạm tắt. Vui lòng thử lại sau.",
  PREDICT_TIMEOUT:
    "Mô hình không trả kết quả trong thời gian cho phép nên lượt này được ghi nhận là bị lỗi. Vui lòng thử lại.",
  PREDICT_IMAGE_REJECTED:
    "Dịch vụ phân tích từ chối ảnh này. Hãy dùng ảnh X-quang ngực thẳng rõ nét khác.",
  PREDICT_BAD_RESPONSE: "Dịch vụ phân tích trả về kết quả không hợp lệ. Vui lòng thử lại.",
  PREDICT_IMAGE_UNREADABLE: "Không đọc được ảnh đã lưu. Hãy tải lên ảnh khác.",
  PREDICT_INVALID_INPUT:
    "Thông tin lâm sàng có giá trị hệ thống không nhận. Hãy kiểm tra lại các ô đã nhập.",
};
/** Error code of a screening refused because the image is not a lung X-ray (the model found no lungs on it). */
export const NOT_CHEST_XRAY = "NOT_CHEST_XRAY";
/** Shown on the image step: the system checks the image before screening. */
export const XRAY_CHECK_NOTICE =
  "Hệ thống tự động nhận diện ảnh trước khi chẩn đoán. Ảnh không được xác định là phim X-quang phổi sẽ bị từ chối và không được chẩn đoán. Vui lòng sử dụng phim X-quang ngực thẳng, rõ nét, đúng chiều.";
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const RESULT_NOTICE =
  "Kết quả mang tính sàng lọc tham khảo; cần khám bác sĩ chuyên khoa để được chẩn đoán.";
/** What the result is based on, shown on the confirmation step of "Chẩn đoán mới". */
export const MODEL_LIMITATIONS = [
  "Đây là công cụ hỗ trợ sàng lọc; kết quả không thay thế chẩn đoán và đánh giá của bác sĩ.",
  "Khi có phim X-quang ngực thẳng, kết quả được ước tính từ cả phim và thông tin lâm sàng.",
  "Khi chỉ có thông tin lâm sàng, kết quả mang tính gợi ý có nên chụp phim hay không, chưa phải nghi bệnh.",
];
export const MODEL_SCOPE_NOTICE = MODEL_LIMITATIONS.join(" ");
