// Ikonkalar canvas va PDF'da ham chiziladi, shuning uchun SVG fayldan chizig'i (`d`) olinadi.
import users from '@/assets/icons/figUsers.svg?raw'
import building from '@/assets/icons/figBuilding.svg?raw'
import sitemap from '@/assets/icons/figSitemap.svg?raw'

const paths = (raw) => [...raw.matchAll(/\sd="([^"]+)"/g)].map((m) => m[1])

// dx, dy — figUsers faylidagi `translate`; hammasi 18×18 katakda.
export const ICONS = {
  workers: { paths: paths(users), dx: 1.5, dy: 2.25 },
  orgs: { paths: paths(building), dx: 0, dy: 0 },
  depts: { paths: paths(sitemap), dx: 0, dy: 0 }
}

// Kartadagi sonlar: korxonalar, bo'limlar va xodimlar — yozuvsiz, ikonka bilan.
export const statsOf = (n) =>
  [
    n.orgs ? ['orgs', n.orgs] : null,
    n.depts ? ['depts', n.depts] : null,
    n.v === null ? null : ['workers', n.v]
  ].filter(Boolean)
