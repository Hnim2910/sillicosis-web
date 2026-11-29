// "Hiểu về kết quả" on the dashboard. Written for patients; to be reviewed by the medical member of the team.
// Deliberately no reference ranges per label: there is no validated source for them yet (team decision).

export interface ResultGuideSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface ResultOverview {
  health: string;
  context: string;
  advice: string;
}

export interface ResultGuide {
  outcome: "Co" | "Khong";
  title: string;
  summary: string;
  /** Short version for the result page; the full sections are on the dashboard ("Xem chi tiết"). Never cut on
   *  screen: each text is one sentence of at most about 150 characters, so the result card fits one screen. */
  overview: ResultOverview;
  /** Longer version (two sentences) shown instead of `overview` when the result card has room for it (tall windows,
   *  or the card is not limited to one screen). */
  overviewLong: ResultOverview;
  /** Used instead of `overviewLong` for a screening without an X-ray, when given. */
  overviewNoImage?: ResultOverview;
  sections: ResultGuideSection[];
}

export const RESULT_GUIDES: ResultGuide[] = [
  {
    outcome: "Co",
    title: "Có nguy cơ",
    summary:
      "Dữ liệu của bạn có những đặc điểm mà mô hình thường gặp ở người mắc bụi phổi silic. Đây là kết quả sàng lọc, cần bác sĩ chuyên khoa khám và làm thêm xét nghiệm để khẳng định hoặc loại trừ bệnh.",
    overview: {
      health:
        "Bụi silic gây xơ hóa phổi tiến triển âm thầm, không hồi phục; người bệnh thường ho khan kéo dài, khó thở khi gắng sức và dễ mắc lao phổi.",
      context:
        "Bệnh hay gặp ở thợ khai thác, cắt mài đá, sản xuất xi măng, gốm sứ, đúc kim loại; nguy cơ tăng khi tuổi nghề dài, nhiều bụi và thiếu bảo hộ.",
      advice:
        "Bạn nên khám chuyên khoa hô hấp hoặc bệnh nghề nghiệp sớm, đeo khẩu trang lọc bụi N95/P2 khi làm việc và ngừng hút thuốc lá.",
    },
    overviewLong: {
      health:
        "Bụi silic gây xơ hóa phổi tiến triển âm thầm và không hồi phục; người bệnh thường ho khan kéo dài, khó thở khi gắng sức, tức ngực và dễ mắc lao phổi. Phát hiện sớm và ngừng tiếp xúc bụi giúp làm chậm tiến triển, vì vậy kết quả này là lý do để bạn đi khám sớm.",
      context:
        "Bệnh hay gặp ở thợ khai thác, cắt mài đá, sản xuất xi măng, gốm sứ, thủy tinh, đúc kim loại hoặc khoan phá bê tông. Nguy cơ tăng khi tuổi nghề dài, nơi làm việc nhiều bụi, kém thông gió, không phun nước, hoặc chỉ đeo khẩu trang vải, khẩu trang y tế.",
      advice:
        "Bạn nên khám chuyên khoa hô hấp hoặc bệnh nghề nghiệp trong vài tuần tới, mang theo kết quả này và phim X-quang để bác sĩ đọc phim, đo chức năng hô hấp. Trong lúc chờ khám, hãy đeo khẩu trang lọc bụi N95/P2 suốt ca làm việc và ngừng hút thuốc lá.",
    },
    sections: [
      {
        title: "Tình trạng sức khỏe",
        paragraphs: [
          "Bụi phổi silic là tình trạng xơ hóa phổi do hít phải bụi chứa silic tự do (SiO₂) trong thời gian dài. Các hạt bụi đọng lại trong phế nang, gây viêm và tạo các nốt xơ; theo thời gian, mô phổi mất dần độ đàn hồi và khả năng trao đổi khí.",
          "Bệnh thường tiến triển âm thầm qua nhiều năm. Giai đoạn sớm có thể chưa có triệu chứng; khi tiến triển, người bệnh hay gặp ho khan kéo dài, khó thở khi gắng sức rồi cả khi làm việc nhẹ, tức ngực, mệt mỏi, sụt cân.",
          "Tổn thương xơ hóa không hồi phục, nhưng phát hiện sớm và ngừng tiếp xúc bụi giúp làm chậm tiến triển. Người mắc bụi phổi silic cũng dễ mắc lao phổi, viêm phế quản mạn, bệnh phổi tắc nghẽn mạn tính và ung thư phổi hơn người bình thường, nên cần được theo dõi lâu dài.",
        ],
      },
      {
        title: "Đối tượng và môi trường thường gặp",
        bullets: [
          "Bệnh thường gặp ở người làm nghề khai thác, nghiền sàng và chế tác đá, cát; trong đó công việc cắt, mài, đánh bóng đá ốp lát, nhất là đá thạch anh nhân tạo, tạo ra rất nhiều bụi silic.",
          "Công nhân sản xuất xi măng, gạch chịu lửa, gốm sứ, thủy tinh, đúc kim loại bằng khuôn cát hoặc phun cát làm sạch bề mặt cũng phải hít bụi silic hằng ngày.",
          "Người làm xây dựng, khoan đục và phá dỡ bê tông, đào hầm, làm đường có nguy cơ tương tự khi làm việc khô, không có biện pháp giảm bụi.",
          "Nguy cơ của bạn càng cao khi tuổi nghề càng dài, nơi làm việc nhiều bụi, kém thông gió, không phun nước, hoặc khi chỉ đeo khẩu trang vải, khẩu trang y tế vốn không lọc được bụi mịn.",
          "Hút thuốc lá không trực tiếp gây bệnh nhưng làm phổi tổn thương nặng hơn và khiến triệu chứng xuất hiện sớm hơn, vì vậy người làm việc trong môi trường bụi nên bỏ thuốc càng sớm càng tốt.",
        ],
      },
      {
        title: "Lời khuyên",
        bullets: [
          "Đi khám chuyên khoa hô hấp hoặc bệnh nghề nghiệp trong vài tuần tới, mang theo kết quả này và phim X-quang (nếu có).",
          "Bác sĩ có thể chỉ định X-quang ngực đọc theo tiêu chuẩn ILO, đo chức năng hô hấp, chụp CT ngực độ phân giải cao và xét nghiệm lao khi cần.",
          "Giảm tối đa tiếp xúc bụi ngay từ bây giờ: đeo khẩu trang lọc bụi đạt chuẩn N95/P2 vừa khít mặt suốt ca làm việc, phun nước khi cắt mài, dùng hệ thống hút bụi; trao đổi với nơi làm việc về việc chuyển sang vị trí ít bụi.",
          "Ngừng hút thuốc lá; hỏi bác sĩ về tiêm phòng cúm và phế cầu để giảm nguy cơ nhiễm trùng hô hấp.",
          "Bụi phổi silic nghề nghiệp nằm trong danh mục bệnh nghề nghiệp được hưởng bảo hiểm xã hội; hãy giữ lại hồ sơ khám và giấy tờ về quá trình làm việc để làm căn cứ giám định khi cần.",
          "Đi khám ngay nếu khó thở tăng nhanh, ho ra máu, sốt hoặc sụt cân kéo dài không rõ lý do.",
        ],
      },
    ],
  },
  {
    outcome: "Khong",
    title: "Nguy cơ thấp",
    summary:
      "Mô hình chưa ghi nhận đặc điểm gợi ý bụi phổi silic trong dữ liệu bạn cung cấp ở lần khám này. Kết quả chỉ phản ánh thời điểm khám và không loại trừ hoàn toàn bệnh.",
    overview: {
      health:
        "Lần khám này chưa thấy dấu hiệu gợi ý bụi phổi silic, nhưng bệnh có thể xuất hiện sau nhiều năm tiếp xúc nên chưa loại trừ hoàn toàn.",
      context:
        "Kết quả này thường gặp ở người ít tiếp xúc bụi silic, tuổi nghề ngắn, làm việc nơi kiểm soát bụi tốt và dùng bảo hộ đầy đủ.",
      advice:
        "Bạn nên khám sức khỏe nghề nghiệp định kỳ 6–12 tháng/lần, tiếp tục đeo khẩu trang lọc bụi và đi khám sớm nếu ho kéo dài trên 3 tuần.",
    },
    overviewLong: {
      health:
        "Lần khám này chưa thấy dấu hiệu gợi ý bụi phổi silic, phù hợp với người chưa có tổn thương phổi do bụi hoặc tổn thương còn quá nhỏ. Tuy vậy, bệnh thường xuất hiện sau khoảng 10 năm tiếp xúc trở lên, có khi nhiều năm sau khi đã nghỉ việc, nên chưa loại trừ hoàn toàn.",
      context:
        "Kết quả này thường gặp ở người ít tiếp xúc bụi silic, tuổi nghề ngắn, làm việc nơi kiểm soát bụi tốt (phun nước khi cắt mài, hút bụi tại chỗ, thông gió đầy đủ) và dùng bảo hộ đúng cách. Người không hút thuốc, không có triệu chứng hô hấp kéo dài cũng thường có kết quả thuận lợi hơn.",
      advice:
        "Bạn nên khám sức khỏe nghề nghiệp định kỳ 6–12 tháng/lần, có chụp X-quang ngực, và thực hiện chẩn đoán mới sau mỗi lần khám để theo dõi xu hướng. Tiếp tục đeo khẩu trang lọc bụi N95/P2, đi khám sớm nếu ho kéo dài trên 3 tuần, khó thở khi gắng sức hoặc đau ngực.",
    },
    overviewNoImage: {
      health:
        "Lần khám này chưa ghi nhận dấu hiệu gợi ý bụi phổi silic qua các thông tin lâm sàng được cung cấp. Tuy nhiên, bệnh có thể xuất hiện sau nhiều năm tiếp xúc nên chưa thể loại trừ hoàn toàn. Việc theo dõi sức khỏe định kỳ và bổ sung phim X-quang sẽ giúp đánh giá tình trạng phổi đầy đủ hơn.",
      context:
        "Kết quả này thường gặp ở người ít tiếp xúc bụi silic, tuổi nghề ngắn, làm việc tại môi trường có hệ thống kiểm soát bụi tốt và sử dụng đầy đủ phương tiện bảo hộ. Đây cũng là những yếu tố góp phần hạn chế mức độ phơi nhiễm và giảm nguy cơ ảnh hưởng đến sức khỏe hô hấp trong quá trình làm việc.",
      advice:
        "Bạn nên khám sức khỏe nghề nghiệp định kỳ 6–12 tháng/lần, tiếp tục sử dụng khẩu trang lọc bụi phù hợp và tuân thủ các biện pháp bảo hộ tại nơi làm việc. Đồng thời, nên bổ sung phim X-quang ở lần khám tiếp theo để có thêm căn cứ đánh giá và đi khám sớm nếu tình trạng ho kéo dài trên 3 tuần.",
    },
    sections: [
      {
        title: "Tình trạng sức khỏe",
        paragraphs: [
          "Với dữ liệu hiện có, phổi của bạn chưa có dấu hiệu mà mô hình liên hệ với bụi phổi silic. Điều này phù hợp với người chưa có tổn thương phổi do bụi, hoặc tổn thương còn quá nhỏ để thấy được.",
          "Dạng thường gặp của bụi phổi silic xuất hiện sau khoảng 10 năm tiếp xúc trở lên, có khi nhiều năm sau khi đã nghỉ việc. Kết quả sẽ kém chính xác hơn khi chưa có phim X-quang hoặc thông tin lâm sàng còn thiếu, vì vậy việc theo dõi định kỳ vẫn cần thiết nếu bạn từng hoặc đang làm việc trong môi trường có bụi.",
        ],
      },
      {
        title: "Đối tượng và môi trường thường gặp",
        bullets: [
          "Kết quả nguy cơ thấp thường gặp ở người chưa hoặc ít tiếp xúc với bụi chứa silic, hoặc mới làm nghề trong thời gian ngắn.",
          "Người làm việc ở nơi kiểm soát bụi tốt, có phun nước khi cắt mài, có hút bụi tại chỗ, thông gió đầy đủ và được đo môi trường lao động định kỳ cũng ít có nguy cơ hơn.",
          "Việc đeo khẩu trang lọc bụi đạt chuẩn và dùng đủ đồ bảo hộ đúng cách trong suốt ca làm việc giúp giảm đáng kể lượng bụi hít vào phổi.",
          "Người không hút thuốc lá và không có triệu chứng hô hấp kéo dài như ho, khạc đờm, khó thở thường có kết quả sàng lọc thuận lợi hơn.",
        ],
      },
      {
        title: "Lời khuyên",
        bullets: [
          "Nếu đang làm việc với bụi: duy trì khám sức khỏe nghề nghiệp định kỳ (thường 6–12 tháng một lần), có chụp X-quang ngực.",
          "Thực hiện chẩn đoán mới trên hệ thống sau mỗi lần khám để theo dõi xu hướng; nếu lần này chưa có phim, hãy bổ sung phim X-quang ngực thẳng ở lần sau.",
          "Tiếp tục đeo khẩu trang lọc bụi đạt chuẩn N95/P2 và làm ướt vật liệu khi cắt, mài, khoan.",
          "Không hút thuốc lá; tập thể dục đều đặn để duy trì sức khỏe hô hấp.",
          "Đi khám sớm, không chờ lịch định kỳ, nếu ho kéo dài trên 3 tuần, khó thở khi gắng sức, đau ngực hoặc sụt cân không rõ lý do.",
        ],
      },
    ],
  },
];

export const RESULT_GUIDE_NOTE =
  "Thông tin mang tính tham khảo, giúp bạn hiểu kết quả sàng lọc; không thay thế chẩn đoán và tư vấn trực tiếp của bác sĩ.";
