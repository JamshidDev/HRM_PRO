// Hisob/rol almashganda yoki chiqishda tozalanadigan, pinia'dan tashqaridagi modul keshlari.
const handlers = new Set()

export const onScopeReset = (fn) => {
  handlers.add(fn)
}

export const runScopeReset = () => {
  handlers.forEach((fn) => {
    try {
      fn()
    } catch {
      // bitta kesh xatosi qolganlarini to'xtatmasin
    }
  })
}
