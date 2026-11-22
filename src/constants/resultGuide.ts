// "Hiểu về kết quả" on the dashboard. Written for patients; to be reviewed by the medical member of the team.
// The same for everyone: the result is a percentage, not a label, so nothing here depends on the result.

export interface ResultGuideSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface ResultGuide {
  key: "meaning" | "prevent";
  title: string;
  summary: string;
  sections: ResultGuideSection[];
}

export const RESULT_GUIDES: ResultGuide[] = [
  {
    key: "meaning",
    title: "Cách hiểu kết quả",
    summary:
      "Mỗi lượt chẩn đoán cho một con số: khả năng mắc bụi phổi silic ước tính từ thông tin bạn cung cấp. Con số giúp bạn và bác sĩ quyết định cần khám thêm gì, không phải kết luận có bệnh hay không.",
    sections: [
      {
        title: "Con số phần trăm nghĩa là gì",
        paragraphs: [
          "Con số được ước tính từ dữ liệu khám sàng lọc bụi phổi silic ở 5 tỉnh. Ví dụ 30% nghĩa là: trong 10 người có thông tin giống bạn, khoảng 3 người có kết quả khám dương tính.",
          "Hệ thống không xếp loại “có nguy cơ” hay “nguy cơ thấp”. Con số cao hơn là lý do để đi khám sớm hơn; con số thấp không có nghĩa là chắc chắn không mắc bệnh.",
        ],
      },
      {
        title: "Có phim và không phim X-quang",
        bullets: [
          "Lượt có phim X-quang ngực thẳng: con số được ước tính từ cả phim và thông tin lâm sàng, phản ánh đầy đủ hơn tình trạng phổi.",
          "Lượt không có phim: con số chỉ dựa trên thông tin lâm sàng (tuổi nghề, triệu chứng, hút thuốc…), chưa phản ánh tổn thương trên phim. Nên bổ sung phim ở lần khám sau.",
          "Theo dõi con số qua nhiều lần khám giúp thấy xu hướng; nên so sánh các lượt cùng có phim hoặc cùng không có phim.",
        ],
      },
      {
        title: "Khi nào nên đi khám",
        bullets: [
          "Mang kết quả và phim X-quang (nếu có) khi khám chuyên khoa hô hấp hoặc bệnh nghề nghiệp; bác sĩ có thể chỉ định đọc phim theo tiêu chuẩn ILO và đo chức năng hô hấp.",
          "Khám sức khỏe nghề nghiệp định kỳ 6–12 tháng/lần nếu đang làm việc trong môi trường có bụi, có chụp X-quang ngực.",
          "Đi khám sớm, không chờ lịch định kỳ, nếu ho kéo dài trên 3 tuần, khó thở khi gắng sức, đau ngực hoặc sụt cân không rõ lý do.",
          "Đi khám ngay nếu khó thở tăng nhanh, ho ra máu hoặc sốt kéo dài.",
        ],
      },
    ],
  },
  {
    key: "prevent",
    title: "Phòng bệnh bụi phổi silic",
    summary:
      "Bụi phổi silic là xơ hóa phổi do hít bụi chứa silic tự do lâu ngày. Tổn thương không hồi phục, nhưng giảm tiếp xúc bụi và phát hiện sớm giúp làm chậm tiến triển.",
    sections: [
      {
        title: "Bụi phổi silic là gì",
        paragraphs: [
          "Các hạt bụi silic (SiO₂) đọng lại trong phế nang, gây viêm và tạo các nốt xơ; theo thời gian, phổi mất dần độ đàn hồi và khả năng trao đổi khí.",
          "Bệnh tiến triển âm thầm qua nhiều năm, thường xuất hiện sau khoảng 10 năm tiếp xúc trở lên, có khi sau khi đã nghỉ việc. Người mắc bệnh dễ bị thêm lao phổi, bệnh phổi tắc nghẽn mạn tính và ung thư phổi.",
        ],
      },
      {
        title: "Ai dễ mắc",
        bullets: [
          "Khai thác, nghiền, cắt, mài đá; sản xuất xi măng, gạch chịu lửa, gốm sứ, thủy tinh; đúc kim loại dùng khuôn cát; phun cát.",
          "Xây dựng, khoan, đục, phá dỡ bê tông, đào hầm và làm đường.",
          "Nguy cơ tăng khi tuổi nghề dài, làm khô không phun nước, nơi làm việc kém thông gió, không đeo khẩu trang lọc bụi, và khi hút thuốc lá.",
        ],
      },
      {
        title: "Phòng bụi nơi làm việc",
        bullets: [
          "Đeo khẩu trang lọc bụi đạt chuẩn N95/P2 vừa khít mặt suốt ca làm việc; khẩu trang vải hoặc khẩu trang y tế không lọc được bụi mịn.",
          "Ưu tiên cắt, mài, khoan ướt; dùng hút bụi tại chỗ và giữ nơi làm việc thông gió.",
          "Không hút thuốc lá: thuốc lá cộng thêm bụi silic làm phổi tổn thương nặng và nhanh hơn.",
          "Bụi phổi silic nghề nghiệp nằm trong danh mục bệnh nghề nghiệp được hưởng bảo hiểm xã hội; hãy giữ hồ sơ khám và giấy tờ về quá trình làm việc.",
        ],
      },
    ],
  },
];

export const RESULT_GUIDE_NOTE =
  "Thông tin mang tính tham khảo, giúp bạn hiểu kết quả sàng lọc; không thay thế chẩn đoán và tư vấn trực tiếp của bác sĩ.";
