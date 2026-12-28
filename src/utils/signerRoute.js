// Marshrut → so'rov: kelishuvchilar tartib bilan, tanishuvchilar (`view`) navbatsiz oxirida.
export const signersToRequest = (items, sequential) => {
  const signers = items.filter((v) => v.role !== 'view')
  const viewers = items.filter((v) => v.role === 'view')
  return [
    ...signers.map((v, idx) => ({ id: v.id, order: sequential ? idx + 1 : 1, role: 'sign' })),
    ...viewers.map((v) => ({ id: v.id, order: 1, role: 'view' }))
  ]
}

// Yangi qo'shilganlar tanishuvchilardan oldin turadi.
export const viewersLast = (items) => [
  ...items.filter((v) => v.role !== 'view'),
  ...items.filter((v) => v.role === 'view')
]
