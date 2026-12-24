import type { StudyPack } from '../types/study';
import { TRIET_HOC_PART_1 } from './trietHoc/part1';
import { TRIET_HOC_PART_2 } from './trietHoc/part2';
import { TRIET_HOC_PART_3 } from './trietHoc/part3';
import { TRIET_HOC_PART_4 } from './trietHoc/part4';
import { TRIET_HOC_PART_5 } from './trietHoc/part5';
import { TRIET_HOC_PART_6 } from './trietHoc/part6';
import { TRIET_HOC_PART_7 } from './trietHoc/part7';

export const TRIET_HOC_PACK_ID = 'triet-hoc-mac-lenin-314';

export const TRIET_HOC_PACK: StudyPack = {
  id: TRIET_HOC_PACK_ID,
  subject: 'Triết học Mác-Lênin',
  title: 'Ngân Hàng 314 Câu Trắc Nghiệm Triết Học Mác-Lênin',
  emoji: '🏛️',
  colorTheme: 'lavender',
  summary:
    'Notebook ôn tập trọn bộ 314 câu hỏi trắc nghiệm từ file CÂU HỎI TRIẾT HỌC (69 trang), kèm 6 bài tóm tắt trọng tâm, sơ đồ tư duy 3 cấp, 24 flashcard vàng và lưu tiến trình chinh phục trực tiếp qua Google Sheets cho Yến Nhi!',
  estimatedMinutes: 120,
  createdAt: '2026-12-23T08:15:00.000Z',
  updatedAt: '2026-12-23T08:15:00.000Z',
  lessons: [
    {
      id: 'th-l1',
      title: '1. Triết học & Vấn đề cơ bản của triết học',
      icon: '🧭',
      keyPoint:
        'Triết học là hạt nhân lý luận của thế giới quan, nghiên cứu những quy luật vận động và phát triển chung nhất của tự nhiên, xã hội và tư duy.',
      bullets: [
        '"Philosophia" (Hy Lạp cổ đại) nghĩa là tình yêu đối với sự thông thái; thế giới quan triết học là hình thái chung nhất, phổ biến nhất.',
        'Tri thức là cơ sở trực tiếp hình thành thế giới quan; niềm tin và lý tưởng biến tri thức thành kim chỉ nam hành động.',
        'Mặt thứ nhất (bản thể luận): Vật chất hay ý thức có trước? Chia thành Chủ nghĩa duy vật, Chủ nghĩa duy tâm (chủ quan / khách quan) và Nhị nguyên luận.',
        'Mặt thứ hai (nhận thức luận): Con người có nhận thức được thế giới không? Chia thành Khả tri luận và Bất khả tri luận.',
      ],
      example:
        'Câu "Cha mẹ sinh con, trời sinh tính" thể hiện duy tâm khách quan; còn "Có thực mới vực được đạo" mang tinh thần duy vật.',
      memoryTip: 'Mặt 1 hỏi CÓ TRƯỚC (DV / DT) — Mặt 2 hỏi BIẾT ĐƯỢC KHÔNG (Khả tri / Bất khả tri).',
    },
    {
      id: 'th-l2',
      title: '2. Vật chất, Ý thức & Phương pháp luận',
      icon: '⚛️',
      keyPoint:
        'Vật chất là thực tại khách quan có trước và quyết định ý thức; ý thức có tính độc lập tương đối và tác động trở lại vật chất qua hoạt động thực tiễn.',
      bullets: [
        'Định nghĩa Lênin: Vật chất là thực tại khách quan được cảm giác chép lại, chụp lại, phản ánh và tồn tại không lệ thuộc vào cảm giác.',
        'Vận động là mọi sự biến đổi nói chung, tuyệt đối & vĩnh viễn; đứng im là tương đối, tạm thời. Không gian & thời gian là hình thức tồn tại của vật chất vận động.',
        'Nguồn gốc của ý thức: Tự nhiên (bộ óc người + thế giới khách quan) và Xã hội (lao động + ngôn ngữ — quyết định trực tiếp).',
        'Kết cấu ý thức: Tri thức (quan trọng nhất), tình cảm, ý chí. Bản chất: hình ảnh chủ quan của thế giới khách quan, phản ánh tích cực, sáng tạo.',
      ],
      example:
        'Những phát hiện cuối thế kỷ XIX (tia X, phóng xạ, điện tử) không làm "vật chất tiêu tan" mà phá bỏ giới hạn hiểu biết cũ về nguyên tử.',
      memoryTip: 'Nguyên tắc vàng: Tôn trọng khách quan + Phát huy năng động chủ quan (tránh ỷ lại, bảo thủ, nóng vội).',
    },
    {
      id: 'th-l3',
      title: '3. Phép biện chứng duy vật: Nguyên lý & Quy luật',
      icon: '🔄',
      keyPoint:
        'Phép biện chứng duy vật là "linh hồn sống" của chủ nghĩa Mác, xem xét sự vật trong mối liên hệ phổ biến, vận động và phát triển không ngừng.',
      bullets: [
        '2 nguyên lý: Mối liên hệ phổ biến (khách quan, phổ biến, đa dạng → Nguyên tắc toàn diện) và Sự phát triển (→ Nguyên tắc phát triển).',
        'Quy luật Mâu thuẫn (hạt nhân của phép biện chứng): chỉ ra NGUỒN GỐC, động lực bên trong của sự phát triển.',
        'Quy luật Lượng – Chất: chỉ ra CÁCH THỨC phát triển (độ → điểm nút → bước nhảy); tránh nóng vội, đốt cháy giai đoạn.',
        'Quy luật Phủ định của phủ định: chỉ ra KHUYNH HƯỚNG phát triển theo đường xoáy ốc, có tính khách quan và tính kế thừa.',
      ],
      example:
        'Nước ở 100°C chuyển từ lỏng sang hơi: 100°C là điểm nút, chuyển trạng thái là bước nhảy. "Không ai tắm hai lần trên một dòng sông" (Hêraclit).',
      memoryTip: 'Mâu thuẫn = NGUỒN GỐC • Lượng–Chất = CÁCH THỨC • Phủ định của phủ định = KHUYNH HƯỚNG.',
    },
    {
      id: 'th-l4',
      title: '4. Lý luận nhận thức & Vai trò của thực tiễn',
      icon: '🔬',
      keyPoint:
        'Thực tiễn là cơ sở, động lực, mục đích của nhận thức và là tiêu chuẩn khách quan duy nhất để kiểm tra chân lý.',
      bullets: [
        '3 hình thức cơ bản của thực tiễn: (1) Hoạt động sản xuất vật chất (cơ bản nhất), (2) Chính trị – xã hội, (3) Thực nghiệm khoa học.',
        'Con đường nhận thức: Từ nhận thức cảm tính (trực quan sinh động) → nhận thức lý tính (tư duy trừu tượng) → quay về thực tiễn.',
        'Chân lý có tính khách quan (nội dung thuộc về thế giới khách quan), tính cụ thể, tính tương đối và tính tuyệt đối.',
        'Cái chung chỉ tồn tại trong cái riêng, thông qua cái riêng; muốn nhận thức cái chung phải xuất phát từ nghiên cứu cái riêng.',
      ],
      example:
        'Muốn bác bỏ một quan điểm sai lầm hay chứng minh một giả thuyết khoa học, cuối cùng phải dựa vào thực tiễn kiểm chứng.',
      memoryTip: '3 hình thức thực tiễn: Sản xuất vật chất – Chính trị xã hội – Thực nghiệm khoa học.',
    },
    {
      id: 'th-l5',
      title: '5. Hình thái KT-XH: LLSX, QHSX, CSHT & KTTT',
      icon: '🏗️',
      keyPoint:
        'Sản xuất vật chất là nền tảng của xã hội; quy luật QHSX phù hợp LLSX và CSHT quyết định KTTT chi phối tiến trình lịch sử – tự nhiên.',
      bullets: [
        'Phương thức sản xuất = Lực lượng sản xuất (người lao động + tư liệu sản xuất) + Quan hệ sản xuất (sở hữu, quản lý, phân phối).',
        'Trong LLSX: Người lao động giữ vai trò quyết định hàng đầu; công cụ lao động là yếu tố động nhất, cách mạng nhất.',
        'Cơ sở hạ tầng (CSHT) là toàn bộ các QHSX / thành phần kinh tế (nhà nước, tập thể, tư nhân, FDI) — KHÔNG phải đường sá cầu cống!',
        'Kiến trúc thượng tầng (KTTT) gồm hệ tư tưởng (Mác-Lênin, tư tưởng HCM, pháp luật, đạo đức…) và thiết chế (Nhà nước, Đảng, Mặt trận…).',
      ],
      example:
        'Việt Nam quá độ lên CNXH bỏ qua chế độ TBCN = không xác lập vị trí thống trị của QHSX và KTTT tư bản chủ nghĩa, vẫn kế thừa thành tựu nhân loại.',
      memoryTip: 'CSHT = CÁC THÀNH PHẦN KINH TẾ • KTTT = TƯ TƯỞNG + THIẾT CHẾ (chính trị, pháp luật gắn trực tiếp CSHT).',
    },
    {
      id: 'th-l6',
      title: '6. Tồn tại XH, Ý thức XH, Giai cấp & Con người',
      icon: '👥',
      keyPoint:
        'Tồn tại xã hội quyết định ý thức xã hội; quần chúng nhân dân là chủ thể sáng tạo và lực lượng quyết định sự phát triển của lịch sử.',
      bullets: [
        'Tồn tại xã hội gồm 3 yếu tố: Phương thức sản xuất vật chất (cơ bản nhất), điều kiện tự nhiên và dân số.',
        'Ý thức xã hội chia thành Tâm lý xã hội (trực tiếp, tự phát: phong tục, Tết, tình cảm) và Hệ tư tưởng (khái quát lý luận: chủ nghĩa yêu nước, học thuyết).',
        'Tính độc lập tương đối của ý thức xã hội: lạc hậu hơn ("trọng nam khinh nữ", "trời sinh voi"), vượt trước, kế thừa, tác động qua lại và tác động trở lại.',
        'Bản chất con người là tổng hòa các mối quan hệ xã hội; tha hóa chỉ có ở xã hội tư hữu/giai cấp; lịch sử cộng đồng: Thị tộc → Bộ lạc → Bộ tộc → Dân tộc.',
      ],
      example:
        'Tục ngữ "Chuồn chuồn bay thấp thì mưa..." thuộc ý thức thông thường; "Chủ nghĩa yêu nước" thuộc hệ tư tưởng; "Tết cổ truyền" thuộc tâm lý xã hội.',
      memoryTip: 'Phân biệt nhanh: Tự phát / thói quen / lễ Tết = TÂM LÝ XÃ HỘI • Học thuyết / "Chủ nghĩa..." = HỆ TƯ TƯỞNG.',
    },
  ],
  mindMap: {
    id: 'th-root',
    label: 'Triết học Mác-Lênin',
    emoji: '🏛️',
    note: 'Hệ thống toàn bộ kiến thức cốt lõi tương ứng ngân hàng 314 câu hỏi trắc nghiệm.',
    children: [
      {
        id: 'th-m1',
        label: '1. Vấn đề cơ bản & TGQ',
        emoji: '🧭',
        note: 'Nền tảng phân định mọi trường phái triết học.',
        children: [
          { id: 'th-m1-1', label: 'Thế giới quan triết học', note: 'Chung nhất, phổ biến nhất; tri thức là cơ sở trực tiếp.' },
          { id: 'th-m1-2', label: 'Mặt 1: Bản thể luận', note: 'Vật chất vs Ý thức → Duy vật / Duy tâm / Nhị nguyên.' },
          { id: 'th-m1-3', label: 'Mặt 2: Nhận thức luận', note: 'Biết được thế giới không → Khả tri / Bất khả tri.' },
        ],
      },
      {
        id: 'th-m2',
        label: '2. Vật chất & Ý thức',
        emoji: '⚛️',
        note: 'Trụ cột của Chủ nghĩa duy vật biện chứng.',
        children: [
          { id: 'th-m2-1', label: 'Định nghĩa Lênin', note: 'Thực tại khách quan, không lệ thuộc cảm giác.' },
          { id: 'th-m2-2', label: 'Vận động, KG & TG', note: 'Vận động tuyệt đối; đứng im tương đối tạm thời.' },
          { id: 'th-m2-3', label: 'Nguồn gốc & bản chất ý thức', note: 'Tự nhiên (óc + TGKQ) & Xã hội (lao động + ngôn ngữ).' },
        ],
      },
      {
        id: 'th-m3',
        label: '3. Phép biện chứng DV',
        emoji: '🔄',
        note: 'Phương pháp luận chung nhất — "linh hồn sống".',
        children: [
          { id: 'th-m3-1', label: '2 Nguyên lý cơ bản', note: 'Mối liên hệ phổ biến & Phát triển.' },
          { id: 'th-m3-2', label: '3 Quy luật phổ biến', note: 'Mâu thuẫn (nguồn gốc), Lượng–Chất (cách thức), Phủ định (khuynh hướng).' },
          { id: 'th-m3-3', label: 'Các cặp phạm trù', note: 'Cái riêng–chung, Nguyên nhân–kết quả, Tất nhiên–ngẫu nhiên, Bản chất–hiện tượng.' },
        ],
      },
      {
        id: 'th-m4',
        label: '4. Thực tiễn & Chân lý',
        emoji: '🔬',
        note: 'Lý luận nhận thức duy vật biện chứng.',
        children: [
          { id: 'th-m4-1', label: '3 Hình thức thực tiễn', note: 'Sản xuất vật chất, Chính trị – XH, Thực nghiệm khoa học.' },
          { id: 'th-m4-2', label: '2 Giai đoạn nhận thức', note: 'Cảm tính (mở đầu) → Lý tính (trừu tượng).' },
          { id: 'th-m4-3', label: 'Tiêu chuẩn chân lý', note: 'Thực tiễn là tiêu chuẩn khách quan duy nhất.' },
        ],
      },
      {
        id: 'th-m5',
        label: '5. Hình thái KT-XH',
        emoji: '🏗️',
        note: 'Cấu trúc kinh tế và chính trị của xã hội.',
        children: [
          { id: 'th-m5-1', label: 'LLSX & QHSX', note: 'Người LĐ quyết định; công cụ LĐ động nhất; sở hữu TLSX quyết định địa vị.' },
          { id: 'th-m5-2', label: 'Cơ sở hạ tầng', note: 'Các thành phần kinh tế: nhà nước, tập thể, tư nhân, FDI.' },
          { id: 'th-m5-3', label: 'Kiến trúc thượng tầng', note: 'Hệ tư tưởng & thiết chế (Đảng, Nhà nước, Mặt trận).' },
        ],
      },
      {
        id: 'th-m6',
        label: '6. Ý thức XH & Con người',
        emoji: '👥',
        note: 'Quy luật phát triển tinh thần & vai trò nhân dân.',
        children: [
          { id: 'th-m6-1', label: 'Tồn tại XH quyết định YTXH', note: 'PTSX vật chất là yếu tố cơ bản nhất của tồn tại XH.' },
          { id: 'th-m6-2', label: 'Tâm lý XH vs Hệ tư tưởng', note: 'Tự phát (lễ Tết, thói quen) vs Lý luận (học thuyết, chủ nghĩa).' },
          { id: 'th-m6-3', label: 'Con người & QC Nhân dân', note: 'Tổng hòa QHXH; QC nhân dân quyết định lịch sử & bảo tồn văn hóa.' },
        ],
      },
    ],
  },
  flashcards: [
    { id: 'th-f1', front: '"Philosophia" trong tiếng Hy Lạp cổ đại nghĩa là gì?', back: 'Tình yêu đối với sự thông thái (philo + sophia).', hint: '2 yếu tố: yêu mến + thông thái' },
    { id: 'th-f2', front: 'Mặt thứ nhất của vấn đề cơ bản của triết học hỏi gì?', back: 'Giữa vật chất và ý thức cái nào có trước, cái nào có sau, cái nào quyết định cái nào.', hint: 'Bản thể luận' },
    { id: 'th-f3', front: 'Mặt thứ hai của vấn đề cơ bản của triết học chia thành 2 trào lưu nào?', back: 'Khả tri luận (biết được bản chất sự vật) và Bất khả tri luận.', hint: 'Nhận thức luận' },
    { id: 'th-f4', front: 'Duy tâm chủ quan vs Duy tâm khách quan khác nhau thế nào?', back: 'Chủ quan: quy thế giới về cảm giác/ý thức cá nhân. Khách quan: quy về tinh thần khách quan (ý niệm tuyệt đối, trời, Thượng đế).', hint: 'Cá nhân vs Siêu nhiên khách quan' },
    { id: 'th-f5', front: 'Định nghĩa vật chất của V.I.Lênin nhấn mạnh thuộc tính nào?', back: 'Thực tại khách quan — tồn tại bên ngoài và không lệ thuộc vào cảm giác con người.', hint: '4 chữ vàng' },
    { id: 'th-f6', front: 'Vận động vs Đứng im theo CNDVBC?', back: 'Vận động là mọi sự biến đổi nói chung, tuyệt đối & vĩnh viễn. Đứng im chỉ là tương đối, tạm thời.', hint: 'Tuyệt đối vs Tương đối' },
    { id: 'th-f7', front: 'Nguồn gốc TỰ NHIÊN của ý thức gồm 2 yếu tố nào?', back: 'Bộ óc con người và thế giới khách quan tác động vào bộ óc đó.', hint: 'Không gồm lao động & ngôn ngữ!' },
    { id: 'th-f8', front: 'Nguồn gốc XÃ HỘI (trực tiếp quyết định) sự ra đời ý thức là gì?', back: 'Lao động và ngôn ngữ (trong hoạt động thực tiễn).', hint: 'Phân biệt người với động vật' },
    { id: 'th-f9', front: 'Yếu tố quan trọng nhất trong kết cấu của ý thức?', back: 'Tri thức — vì muốn cải tạo sự vật phải có hiểu biết sâu sắc về nó.', hint: 'Cơ sở của tình cảm & ý chí' },
    { id: 'th-f10', front: '3 phát minh khoa học tự nhiên thế kỷ XIX ảnh hưởng triết học Mác?', back: 'Định luật bảo toàn & chuyển hóa năng lượng; Thuyết tế bào; Thuyết tiến hóa của Đácuyn.', hint: 'Lý – Sinh – Tiến hóa' },
    { id: 'th-f11', front: '3 tính chất cơ bản của mối liên hệ phổ biến?', back: 'Tính khách quan, tính phổ biến, tính đa dạng & phong phú.', hint: 'Rút ra Nguyên tắc toàn diện' },
    { id: 'th-f12', front: 'Quy luật nào là HẠT NHÂN của phép biện chứng duy vật?', back: 'Quy luật thống nhất và đấu tranh của các mặt đối lập (Quy luật Mâu thuẫn) — chỉ ra nguồn gốc phát triển.', hint: 'Chỉ ra NGUỒN GỐC' },
    { id: 'th-f13', front: 'Nóng vội, đốt cháy giai đoạn là vi phạm quy luật nào?', back: 'Quy luật từ những thay đổi về lượng dẫn đến những thay đổi về chất và ngược lại.', hint: 'Nước 100°C chuyển sang hơi' },
    { id: 'th-f14', front: '3 hình thức cơ bản của hoạt động thực tiễn?', back: 'Sản xuất vật chất (cơ bản nhất), chính trị – xã hội, và thực nghiệm khoa học.', hint: 'Không phải "cách mạng XH" nói riêng' },
    { id: 'th-f15', front: 'Tiêu chuẩn khách quan duy nhất để kiểm tra chân lý là gì?', back: 'Thực tiễn!', hint: 'Chỉ thực tiễn mới kiểm chứng được' },
    { id: 'th-f16', front: 'Yếu tố nào giữ vai trò quyết định hàng đầu vs động nhất trong LLSX?', back: 'Quyết định hàng đầu: Người lao động. Động nhất, cách mạng nhất: Công cụ lao động.', hint: 'Đừng nhầm 2 câu này nhé!' },
    { id: 'th-f17', front: 'Yếu tố nào quyết định địa vị kinh tế – xã hội của một giai cấp?', back: 'Quan hệ sở hữu đối với tư liệu sản xuất.', hint: 'Thuộc quan hệ sản xuất' },
    { id: 'th-f18', front: 'Cơ sở hạ tầng theo triết học Mác-Lênin ở Việt Nam hiện nay là gì?', back: 'Toàn bộ các thành phần kinh tế hợp thành cơ cấu kinh tế (kinh tế nhà nước, tập thể, tư nhân, FDI) — KHÔNG phải đường sá cầu cống!', hint: 'Bẫy thi cực hay ra' },
    { id: 'th-f19', front: 'Bộ phận nào của KTTT quan hệ trực tiếp vs gián tiếp với CSHT?', back: 'Trực tiếp: Chính trị, pháp luật. Gián tiếp: Triết học, đạo đức, nghệ thuật, tôn giáo.', hint: 'Chính trị & pháp luật sát kinh tế nhất' },
    { id: 'th-f20', front: '3 yếu tố cấu thành tồn tại xã hội? Yếu tố cơ bản nhất?', back: 'Điều kiện tự nhiên, dân số và phương thức sản xuất vật chất (cơ bản nhất).', hint: 'PTSX đứng đầu' },
    { id: 'th-f21', front: 'Tâm lý xã hội vs Hệ tư tưởng khác nhau điểm gì?', back: 'Tâm lý XH: trực tiếp, tự phát (thói quen, Tết, tinh thần yêu nước). Hệ tư tưởng: lý luận hệ thống hóa (chủ nghĩa yêu nước, Mác-Lênin).', hint: 'Tinh thần ≠ Chủ nghĩa' },
    { id: 'th-f22', front: 'Nguồn gốc sâu xa vs trực tiếp dẫn đến cách mạng xã hội?', back: 'Sâu xa: mâu thuẫn LLSX và QHSX. Trực tiếp: đấu tranh giai cấp.', hint: 'Sâu xa = kinh tế, Trực tiếp = giai cấp' },
    { id: 'th-f23', front: 'Bản chất con người theo triết học Mác-Lênin là gì?', back: 'Tổng hòa các mối quan hệ xã hội (trong tính hiện thực của nó).', hint: 'Câu kinh điển của C.Mác' },
    { id: 'th-f24', front: 'Lực lượng nào quyết định lịch sử & bảo tồn giá trị văn hóa tinh thần?', back: 'Quần chúng nhân dân!', hint: 'Không phải cá nhân lãnh tụ hay nhóm nhỏ' },
  ],
  quizzes: [
    ...TRIET_HOC_PART_1,
    ...TRIET_HOC_PART_2,
    ...TRIET_HOC_PART_3,
    ...TRIET_HOC_PART_4,
    ...TRIET_HOC_PART_5,
    ...TRIET_HOC_PART_6,
    ...TRIET_HOC_PART_7,
  ],
};
