// Lotin/kirill, yangi alifbo va apostrof farqlarini yo'qotadi — qidiruv yozilishga bog'liq bo'lmasin.
const LETTERS = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q',
  ғ: 'g', ҳ: 'h', ş: 'sh', ç: 'ch', ö: 'o', ğ: 'g'
}

export const normalizeSearchText = (text) =>
  String(text ?? '')
    .toLowerCase()
    .replace(/[а-яёўқғҳşçöğ]/g, (ch) => LETTERS[ch] ?? ch)
    .replace(/['`´‘’ʻʼ]/g, '')

// n-select `:filter` — F.I.Sh. va lavozim bo'yicha, so'zlar istalgan tartibda.
export const filterPerson = (pattern, option) => {
  const haystack = normalizeSearchText(
    [
      option?.last_name,
      option?.first_name,
      option?.middle_name,
      option?.position?.name ?? option?.position,
      option?.kindName
    ]
      .filter(Boolean)
      .join(' ')
  )
  return normalizeSearchText(pattern)
    .split(/\s+/)
    .every((word) => haystack.includes(word))
}
