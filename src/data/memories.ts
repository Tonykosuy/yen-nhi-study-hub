export interface MemoryPhoto {
  id: string;
  src: string;
  caption: string;
  tag: string;
  tilt: string;
  tapeClass?: string;
}

export function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${relativePath.replace(/^\.?\//, '')}`;
}

export const STICKERS = {
  study: 'stickers/sticker-study.png',
  cheer: 'stickers/sticker-cheer.png',
  trophy: 'stickers/sticker-trophy.png',
  hug: 'stickers/sticker-hug.png',
  bunny: 'stickers/sticker-bunny.png',
};

export const MEMORY_PHOTOS: MemoryPhoto[] = [
  {
    id: 'm1',
    src: 'photos/memory-1.jpg',
    caption: 'A.Phúc & B.Nhi chụp cùng nhau nè 💖',
    tag: 'Studio',
    tilt: '-rotate-2',
    tapeClass: '',
  },
  {
    id: 'm2',
    src: 'photos/memory-2.jpg',
    caption: 'Chọc má lúm đồng tiền của em bé 😘',
    tag: 'Cute lắm',
    tilt: 'rotate-2',
    tapeClass: 'washi-tape-lavender',
  },
  {
    id: 'm3',
    src: 'photos/memory-3.jpg',
    caption: 'Em bé xinh nhất hệ mặt trời 🌷',
    tag: 'Hoa hồng',
    tilt: '-rotate-1',
    tapeClass: 'washi-tape-mint',
  },
  {
    id: 'm4',
    src: 'photos/memory-4.webp',
    caption: 'Ôm gấu bông và hoa hướng dương gửi Nhi 🌻',
    tag: 'Quà xinh',
    tilt: 'rotate-1',
    tapeClass: '',
  },
  {
    id: 'm5',
    src: 'photos/memory-5.webp',
    caption: 'Bó hoa hồng phấn dành tặng em bé 💐',
    tag: 'Kỷ niệm',
    tilt: '-rotate-2',
    tapeClass: 'washi-tape-lavender',
  },
  {
    id: 'm6',
    src: 'photos/memory-6.jpg',
    caption: 'Hẹn hò ăn ramen & gà chiên giòn rụm 🍜',
    tag: 'Date night',
    tilt: 'rotate-2',
    tapeClass: 'washi-tape-mint',
  },
  {
    id: 'm7',
    src: 'photos/memory-7.jpg',
    caption: 'Chữ "Nhi" vẽ tay siêu đáng yêu 🎨',
    tag: 'Doodle',
    tilt: '-rotate-1',
    tapeClass: '',
  },
];

export const GREETING_NOTES: string[] = [
  'Hôm nay em bé chỉ cần cố gắng hơn hôm qua 1% thôi là giỏi lắm rồi! 💖',
  'Mỏi mắt thì đứng dậy uống ngụm nước rồi quay lại học tiếp nhé bé ơi 🥤',
  'A.Phúc luôn tự hào về sự chăm chỉ của Vũ Hà Yến Nhi 🌷',
  'Ôn bài nhẹ nhàng, hiểu bản chất rồi đi ngủ sớm cho xinh nha em ✨',
  'Mỗi câu hỏi em làm đúng là thêm một chiếc sticker tự hào bỏ túi! ⭐',
  'Không cần học vội đâu, chia nhỏ từng phần rồi mình chinh phục hết nhé 🧸',
];

export const QUIZ_CORRECT_NOTES: string[] = [
  'Giỏi quá trờiiii! Đúng rồi nè em bé ơi 🎉',
  '10 điểm không có nhưng! A.Phúc vỗ tay rào rào 👏',
  'Chuẩn không cần chỉnh luôn, Nhi đỉnh quá à 💖',
  'Quá xuất sắc! Thưởng ngay một cái ôm thật chặt 🤗',
  'Não bộ em bé đang tỏa sáng lấp lánh rồi đó ✨',
];

export const QUIZ_WRONG_NOTES: string[] = [
  'Hông sao đâu em bé ơi, sai lúc ôn là vào thi nhớ mãi luôn đó 🤗',
  'Ôm cái lấy tinh thần nào! Đọc phần giải thích dưới đây nha 🌷',
  'Chút xíu nữa thôi là trúng rồi, mình ghi chú lại câu này nhé 💕',
  'Sai một lần cho nhớ tận xương tủy nè, cố lên em yêu! 🧸',
];

export const QUIZ_VICTORY_NOTES: string[] = [
  'Xuất sắc quá em bé Vũ Hà Yến Nhi! Tự hào hết nấc luôn 🏆💖',
  'Đỉnh cao quá trời! Xứng đáng một ly trà sữa thưởng nóng nha 🧋✨',
  'Ôn bài kiểu này thì thi kiểu gì cũng auto điểm cao thôi em ơi 🎉',
];

export const LOVE_NOTES: string[] = [
  'Gửi Vũ Hà Yến Nhi: Em là điều ngọt ngào nhất làm mỗi ngày của anh trở nên rực rỡ. Học mệt thì nghỉ xíu rồi anh thương nhé 💖',
  'Dù đề cương có dài tới đâu, mình cũng chỉ cần đi từng bước nhỏ thôi. Anh luôn ở bên cổ vũ em bé từng chút một 🌷',
  'Nhắc nhỏ nè: nhớ uống đủ nước, ngồi thẳng lưng, đừng thức khuya quá 12h nha em yêu! 🥤✨',
  'Cảm ơn em bé đã luôn cố gắng và thật đáng yêu theo cách riêng của mình. Chúc em ôn đâu trúng đó! 🍀',
  'Sau mùa thi này mình lại đi ăn ramen, uống trà sữa và chụp thật nhiều ảnh xinh nữa nha 📸🍜',
  'Em không cần phải hoàn hảo mọi lúc — với anh, sự nỗ lực hôm nay của em đã tuyệt vời 100 điểm rồi! 🧸',
  'Khi nào thấy áp lực quá, mở Góc Kỷ Niệm lên xem lại nụ cười của tụi mình để nạp năng lượng nha em 💕',
];

export function pickRandom<T>(items: T[], exclude?: T): T {
  if (items.length <= 1) return items[0];
  const filtered = exclude !== undefined ? items.filter((i) => i !== exclude) : items;
  const pool = filtered.length > 0 ? filtered : items;
  return pool[Math.floor(Math.random() * pool.length)];
}
