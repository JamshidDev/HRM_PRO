// Blanka o'lchami — Figma «Organizations list» maketidan (px). Hamma korxona blankasi bitta standart
// o'lchamda (654×87); backend DOCX/PDF ga ham aynan shu o'lcham va joylashuv bilan qo'yadi.
// Matn bloklari: center — markaz x, top — yuqori y, lines — ko'pi bilan qatorlar soni.
export const BLANK_LAYOUT = {
  width: 654,
  height: 87,
  logo: { left: 17, top: 9, width: 47, height: 63 },
  line: { left: 0, top: 49, width: 655.007, height: 38 },
  shape: { left: 412.37, top: 52, width: 242.63, height: 32.0223 },
  title: { center: 240, top: 26, width: 358, fontSize: 20, lineHeight: 29, weight: 800, lines: 1 },
  subtitle: { center: 242, top: 53, width: 328, fontSize: 14, lineHeight: 15, weight: 700, lines: 2 }
}

// Blanka turi: 'text' — standart shablonga matn yoziladi, 'image' — tayyor blanka rasmi yuklanadi.
export const BLANK_MODES = ['text', 'image']

// Matn uzunligi chegarasi (belgi) — asosiy cheklov baribir «sig'adimi» tekshiruvi.
export const BLANK_TEXT_MAX = { title: 60, subtitle: 140 }
