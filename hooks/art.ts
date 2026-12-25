import type { Gear, MonsterId, PetId } from '../types'

export type Px = readonly [x: number, y: number, w: number, h: number, color: string]
export type Sprite = { w: number; h: number; px: Px[]; base: number }

const OUTLINE = '#17120f'

// Media figura de frente: la otra mitad es el espejo.
const HALF: Record<MonsterId, { colors: Record<string, string>; rows: string[] }> = {
  rata: {
    colors: { g: '#8a7a6c', d: '#5f5148', l: '#b5a494', p: '#d98f8f', k: '#120d0b', r: '#ff3b2e', w: '#f5efe0' },
    rows: [
      '..ggg......', '.gpppg.....', '.gpppgg....', '.gppggglll.', '..gggggglll', '...gggggggg', '...gkrggggg', '...gkkgggdg',
      '...ggggggdg', '....ggggggp', '.....dggggp', '....dggkkkk', '...ddggkwwk', '..ddgggdkkk', '..dgggggddd', '..dgggllll.', '..dgggllllll'.slice(0, 11), '..dggglllll', '.ppdgglllll', '.ppp.ddllll', '.....pppd..',
    ],
  },
  arana: {
    colors: { b: '#3d2a52', d: '#271a37', l: '#65458a', r: '#ff3b2e', v: '#7ee03a', w: '#efe6d2', j: '#4a345f' },
    rows: [
      '....jj........', '...j..j.......', '..j...jj......', '..j....j..bbbb', '.j.....jjbbbll', '.j..jj..bbbbll', 'j..j..j.bbbblb', 'j.j...jjbbbbbv', '..j....bbbbbvv', '.j..jjjbbbbbbv', '.j.j...dbbbbbb', 'j.j..jjddbbbbb', 'j.j.j...dddddd', '..j.j..dbbbbbb', '.j..j..bbrbrbb', '.j.j...bbbbbrb', 'j..j...dbbbbbb', '...j....dbbwbb', '..j......d.wvd', '...........v..',
    ],
  },
  esqueleto: {
    colors: { w: '#ece3cb', s: '#bfb295', d: '#8a7d63', k: '#17120f', r: '#ff5a2e', m: '#7b8497', b: '#6b4a2c' },
    rows: [
      '........www', '......wwwww', '.....wwwwww', '.....wwwwww', '.....wkkkww', '.....wkrkws', '.....skkkwk', '......swwwk', '......swkwk', '......skwkw', '.......ssss', '.........sd', '...wwwwwwws', '..ww.....sw', '..ws.wwwwws', '..w......sd', '.ww..swwwws', '.ws......sd', '.w....sswws', 'www......sd', 'wsw...dssss', 'w.w...swwss', '......ww.d.', '......ws...', '......ww...', '......ws...', '.....www...', '....wwws...',
    ],
  },
  orco: {
    colors: { g: '#5c9a3c', d: '#3b6b28', l: '#83c257', k: '#17120f', r: '#ffd23b', w: '#f5efe0', b: '#6b4a2c', s: '#8892a6', n: '#4d566a', o: '#b9812f' },
    rows: [
      '........nnnn', '......nnssss', '.....nnsssss', '.....nssssso', '.....noooooo', '..g..dgggggg', '.lggddkkkggg', '..gggdgrkggg', '...gggggggld', '.....ggggggd', '.....gwkkkkk', '.....gwkkwkk', '......dggggg', '...sss.ddddd', '..sssssnbbbb', '.sssnssnnbbb', '.snnndssnnbo', '.gggd.sssnbo', '.lgg..nsssbb', '.lgg..nnssss', '.ggd..bbbboo', '.lgg..obbboo', 'lgggg.nbbbbb', 'gkgkg.nnbbb.', '......ddgg..', '......dggg..', '.....bbbb...', '....bbbbb...',
    ],
  },
  ciclope: {
    colors: { t: '#c79a6b', d: '#94683f', l: '#e3bd8f', k: '#17120f', w: '#fbf6e8', c: '#3a8fd6', b: '#5a3a22', h: '#6a4728', f: '#8b5e34' },
    rows: [
      '..........h', '........hhh', '.....tttttt', '....ttttttt', '....tdddddd', '...ttdwwwww', '...ttwwwccc', '...ttwwwckk', '...ttdwwccc', '...tttddddd', '....ttttttd', '....ttkkkkk', '....ttkwkkk', '.....tttttt', '..tttddtttt', '.tlttttdttt', 'ttltttttttd', 'tlttttttttd', 'tltdtttttld', 'tttdttttttt', 'tltdtttttdd', 'tlt.dtttttt', 'ttt.bbbbbbb', 'tlt.bfbfbfb', 'ttt.bbfbbfb', 'dtd.bbbbbbb', '....ttt.b..', '....tlt....', '....ttt....', '...tttt....',
    ],
  },
  liche: {
    colors: { v: '#5a2f86', d: '#38195a', l: '#8450bd', w: '#e9e2cf', s: '#b5aa8e', k: '#120d17', c: '#5af0d2', o: '#e0a92e' },
    rows: [
      '.....o....o', '.....oo..oo', '.....oooooc', '.....oooooo', '....dwwwwww', '....dwwwwww', '....dwkkkww', '....dwkckws', '....dskkkwk', '....ddswwwk', '.....dskwkw', '.....ddssss', '...vvvddddd', '..vlvvvvdoo', '.vlvvvvvvdo', '.vlvvdvvvvc', 'vvlvd.vvvvc', 'vlvv..vlvvd', 'vlvd..vlvvd', 'vvv...vlvvd', 'wsw...vlvvd', 'w.w..vvlvvd', '.c...vlvvvd', 'c.c..vlvvdd', '....vvlvvvd', '....vlvvvvd', '....vlvvdvd', '...vvd.vd.v', '...d....d..',
    ],
  },
  dragon: {
    colors: { g: '#3f8f3a', d: '#25591f', l: '#6cc35a', y: '#e8c65a', o: '#c8963a', k: '#120d0b', r: '#ff4a22', w: '#fbf6e8', m: '#2c6e42', n: '#1b4a2b' },
    rows: [
      '...........w...', '..........ww...', '.n........wo...', '.nn.......ogggg', 'nmn......ggggll', 'nmmn.....gggggl', 'nmmmn...ggkkggg', 'nmmmmn..ggkrggg', 'nmnmmmn.dggkkgg', 'nmmnmmmnddggggg', 'nmmmnmmmn.dgggd', 'nmnmmnmmmn.gkgg', 'nmmnmmnmmnngggg', 'nmmmnmmnmnndwkw', 'nmmmmnmmnnn.dgg', 'nmnmmmnmnggdddd', 'nmmnmmmnggggyyy', 'nmnnnmmggglgooo', 'nn..nnnggllgyyy', 'n....nggglggooo', '......gggggdyyy', '......ggdggdooo', '.....gggdggdyyy', '.....glgddgdooo', '.....ggg.dgdyyy', '....wgwgdgggooo', '........ggggdyy', '.......ggggd.dd', '......wgwgw....',
    ],
  },
  demonio: {
    colors: { r: '#b8281f', d: '#7a1512', l: '#e2513a', k: '#120d0b', y: '#ffdf4a', w: '#efe6d2', s: '#b3a78c', n: '#4a0f14', m: '#6a1a22', f: '#ff8a1f' },
    rows: [
      '..w...........', '.ww.......w...', '.wss.....ww...', '..wss...wws...', '...wsssswss...', '....wssssrrrrr', '......ssrrrrrl', '.......rrrrrrl', '.n.....rkkkrrr', 'nmn....rkyykrr', 'nmmn...rrkkkrd', 'nmmmn..drrrrrd', 'nmmmmn.drkkkkk', 'nmnmmmnndkwkwk', 'nmmnmmmn.dkkkk', 'nmmmnrrrr.dddd', 'nmmmrrlrrrdrrr', 'nmnrrlrrrrrdrr', 'nnnrlrrrdrrrdd', 'n..rlrr.drlrrr', '...rrrd.drlrrd', '...rrr..ddrrrr', '..rrrd...drrrd', '..rlr....kkkkf', '..wrwr..kkkkff', '..w.w..drrrkkk', '.......rrlr.k.', '.......drrr...', '......drrr....', '.....kkkkk....',
    ],
  },
}

type Grid = (string | undefined)[][]

/** Junta píxeles iguales en cajas y les pone contorno. */
function toSprite(grid: Grid): Sprite {
  const h = grid.length + 2
  const w = Math.max(...grid.map(r => r.length)) + 2
  const at = (x: number, y: number) => grid[y - 1]?.[x - 1]
  const cells: (string | undefined)[] = []
  const count = new Map<string, number>()
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = at(x, y) ?? (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? OUTLINE : undefined)
      cells.push(c)
      if (c) count.set(c, (count.get(c) ?? 0) + 1)
    }
  }
  // Por capas: el color más usado llena la silueta entera y los demás van
  // encima, cada uno libre de pasar por debajo de los que faltan.
  const order = [...count].sort((m, n) => n[1] - m[1]).map(([c]) => c)
  const rank = cells.map(c => (c ? order.indexOf(c) : -1))
  const px: [number, number, number, number, string][] = []
  let base = 0
  order.forEach((color, layer) => {
    const done = new Set<number>()
    const isFree = (x: number, y: number) => x < w && y < h && (rank[y * w + x] ?? -1) >= layer
    for (let i = 0; i < cells.length; i++) {
      if (done.has(i) || (layer === 0 ? rank[i] === -1 : rank[i] !== layer)) continue
      const x = i % w
      const y = Math.floor(i / w)
      let best = [1, 1]
      let wide = w
      for (let tall = 1; isFree(x, y + tall - 1); tall++) {
        let n = 0
        while (n < wide && isFree(x + n, y + tall - 1)) n++
        wide = n
        if (wide * tall > (best[0] ?? 1) * (best[1] ?? 1)) best = [wide, tall]
      }
      const [bw = 1, bh = 1] = best
      for (let r = 0; r < bh; r++) for (let c = 0; c < bw; c++) done.add((y + r) * w + x + c)
      px.push([x, y, bw, bh, color])
    }
    if (layer === 0) base = px.length
  })

  return { w, h, px, base }
}

export const MONSTER_ART = Object.fromEntries(
  Object.entries(HALF).map(([id, { colors, rows }]) => [
    id,
    toSprite(rows.map(r => [...r, ...[...r].reverse()].map(c => colors[c]))),
  ]),
) as Record<MonsterId, Sprite>

const SMALL: Record<PetId, { colors: Record<string, string>; rows: string[] }> = {
  lobo: {
    colors: { g: '#8b95ad', d: '#5d667e', w: '#e6ebf5', k: '#17120f', y: '#ffd23b' },
    rows: ['.g....', '.gg...', '.ggggg', '.ggggg', '.gkygg', '.ggggw', '..gwwk', '...wwk', '..ddgg', '.dgggw', '.dgggw', '.dggww', '.gg.d.', '.ww...'],
  },
  fantasma: {
    colors: { w: '#eef4ff', s: '#b9c8ec', k: '#2a2d4a', p: '#ff9ac0' },
    rows: ['...www', '..wwww', '.wwwww', '.wwwww', '.wkkww', '.wkkww', '.wppww', 'wwwwwk', 'swwwww', '.swwww', '.sswww', '.s.sww', '....s.'],
  },
  dragoncito: {
    colors: { r: '#e2513a', d: '#a02a20', l: '#ff8a5c', y: '#ffd98a', k: '#17120f', w: '#fff8e2', m: '#ffb02e' },
    rows: ['...w...', '...rrrr', '..rrrrr', '..rkwrr', '..rkkrl', '..rrrrl', '...rrkr', 'm...ddd', 'mm.rrry', 'mmmrryy', 'm.mrryy', '...rryy', '..drrry', '..ww.d.'],
  },
  fenix: {
    colors: { y: '#ffe06a', o: '#ff9a2a', r: '#e2481a', k: '#17120f', w: '#fff8e2' },
    rows: ['......y', '.....yo', '....ooo', '....oko', '....ooy', 'y....oy', 'yo..ooo', 'yoo.ooy', 'royoooy', '.rooooy', '..rrooo', '...rroo', '....r.o', '....y.r', '......y'],
  },
}

export const PET_ART = Object.fromEntries(
  Object.entries(SMALL).map(([id, { colors, rows }]) => [
    id,
    toSprite(rows.map(r => [...r, ...[...r].reverse()].map(c => colors[c]))),
  ]),
) as Record<PetId, Sprite>

const METAL = [
  ['#9a7248', '#6e4e2e', '#c49a68'], ['#a9b2c3', '#717b90', '#dfe6f2'], ['#c3cede', '#7f8aa3', '#ffffff'],
  ['#ff8a2a', '#c23c12', '#ffe06a'], ['#4fd18a', '#1d7d55', '#d2ffe0'],
] as const
const PLATE = [['', ''], ['#7d5532', '#a87845'], ['#7c879c', '#a9b4c9'], ['#aab6cc', '#e0a92e'], ['#2f8a4c', '#e8c65a']] as const
const SHIELD = [['', ''], ['#8c95a6', '#c5cddb'], ['#8a5c30', '#c08a4c'], ['#7f8aa3', '#d4dcea'], ['#2c62b8', '#f0c23a']] as const

/** Claude con su equipo puesto, mirando a la derecha. */
export function heroArt(gear: Gear): Sprite {
  const W = 34
  const grid: Grid = Array.from({ length: 29 }, () => Array<string | undefined>(W).fill(undefined))
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (grid[j] && i >= 0 && i < W) grid[j]![i] = c
  }
  const skin = '#d97757'
  const dark = '#b0553a'
  box(6, 9, 18, 13, skin); box(6, 20, 18, 2, dark); box(3, 14, 3, 3, skin); box(24, 14, 3, 3, skin)
  for (const x of [7, 11, 17, 21]) { box(x, 22, 2, 5, skin); box(x, 26, 2, 1, dark) }
  box(12, 12, 2, 4, OUTLINE); box(20, 12, 2, 4, OUTLINE)
  const [plate, trim] = PLATE[gear.armadura] ?? PLATE[0]
  if (gear.armadura) {
    box(6, 17, 18, 5, plate); box(6, 17, 18, 1, trim); box(14, 18, 3, 3, trim); box(5, 15, 3, 3, trim); box(23, 15, 3, 3, trim)
    if (gear.armadura > 1) for (const x of [7, 11, 17, 21]) box(x, 23, 2, 3, plate)
  }
  if (gear.casco === 1) { box(6, 7, 18, 3, '#7d5532'); box(9, 5, 12, 2, '#a87845') }
  if (gear.casco === 2) { box(5, 7, 20, 4, '#8c95a6'); box(8, 5, 14, 2, '#c5cddb'); box(15, 10, 2, 5, '#8c95a6') }
  if (gear.casco === 3) {
    box(5, 7, 20, 4, '#717b90'); box(8, 5, 14, 2, '#a9b2c3'); box(5, 10, 20, 1, '#e0a92e')
    box(3, 5, 2, 4, '#efe6d2'); box(1, 2, 2, 4, '#efe6d2'); box(25, 5, 2, 4, '#efe6d2'); box(27, 2, 2, 4, '#efe6d2')
  }
  if (gear.casco === 4) {
    box(6, 6, 18, 4, '#f0c23a'); box(6, 9, 18, 1, '#b9862a')
    for (const x of [6, 10, 14, 18, 22]) box(x, 3, 2, 3, '#f0c23a')
    box(14, 7, 2, 2, '#e23b3b'); box(8, 7, 2, 2, '#3b9be2'); box(20, 7, 2, 2, '#3b9be2')
  }
  const [blade, edge, shine] = METAL[gear.arma] ?? METAL[0]
  const top = gear.arma === 0 ? 7 : 6 - gear.arma
  box(28, top, 2, 14 - top, blade); box(30, top + 1, 1, 13 - top, edge); box(28, top, 1, 14 - top, shine)
  if (gear.arma > 0) box(26, 14, 7, 1, '#e0a92e')
  box(28, 15, 2, 4, '#5a3a22')
  const [face, rim] = SHIELD[gear.escudo] ?? SHIELD[0]
  if (gear.escudo) {
    box(0, 13, 7, 8, rim); box(1, 14, 5, 6, face); box(1, 21, 5, 1, rim); box(2, 22, 3, 1, rim); box(3, 15, 1, 4, rim); box(2, 16, 3, 1, rim)
  }

  return toSprite(grid)
}

// ---- mapa ----

export const MAP_W = 160
export const MAP_H = 104

type Theme = { base: string; alt: string; spots: [string, string, string]; path: string; wall: string; brick: string; mortar: string }
const THEMES: readonly Theme[] = [
  { base: '#3f7a34', alt: '#447f38', spots: ['#56963f', '#2f6328', '#d8c94e'], path: '#8a6b42', wall: '#2a5a26', brick: '#35702e', mortar: '#1f451c' },
  { base: '#5a5148', alt: '#5f564c', spots: ['#6e6458', '#463f38', '#7d7266'], path: '#6d6256', wall: '#38322d', brick: '#4c443c', mortar: '#28231f' },
  { base: '#454a5c', alt: '#494f62', spots: ['#565d73', '#363a4a', '#7a86a8'], path: '#535a6e', wall: '#2a2d3b', brick: '#3b4053', mortar: '#1d1f2a' },
  { base: '#4a2a24', alt: '#4f2d26', spots: ['#6a382c', '#331b17', '#ff7a1f'], path: '#5f352b', wall: '#2a1512', brick: '#45231d', mortar: '#1b0d0b' },
]

/** El fondo quieto: se dibuja una sola vez por escenario. */
export function mapArt(scene: number): Px[] {
  const t = THEMES[scene] ?? THEMES[0]!
  const out: Px[] = [[0, 0, MAP_W, MAP_H, t.base]]
  let seed = 77 + scene * 31
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let y = 0; y < 6; y++) for (let x = (y % 2) * 16; x < MAP_W; x += 32) out.push([x, 24 + y * 16, 16, Math.min(16, MAP_H - 24 - y * 16), t.alt])
  // Claro de tierra donde se pelea.
  for (const [y, inset] of [[58, 26], [62, 16], [68, 10], [78, 12], [84, 18], [90, 30]] as const) {
    out.push([inset, y, MAP_W - inset * 2, y === 68 ? 10 : 6, t.path])
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rnd() * (MAP_W - 3))
    const y = 26 + Math.floor(rnd() * (MAP_H - 29))
    const c = t.spots[i % 9 === 0 ? 2 : i % 2]!
    out.push([x, y, 1, 2, c], [x + 1, y + 1, 1, 1, c])
  }
  // Muro del fondo.
  out.push([0, 0, MAP_W, 24, t.mortar], [0, 22, MAP_W, 3, t.wall])
  for (let r = 0; r < 3; r++) {
    for (let x = r % 2 ? -8 : 0; x < MAP_W; x += 16) {
      const a = Math.max(0, x)
      const w = Math.min(MAP_W, x + 15) - a
      out.push([a, r * 7 + 1, w, 6, t.brick], [a, r * 7 + 1, w, 1, t.wall === '#2a5a26' ? '#478a3b' : t.spots[0]])
    }
  }
  // Decorado en las esquinas.
  const deco = (x: number, y: number) => {
    if (scene === 0) {
      out.push([x + 6, y + 16, 4, 9, '#5a3a22'], [x + 6, y + 16, 1, 9, '#7d5532'], [x, y + 5, 16, 11, '#234f20'], [x + 2, y + 1, 12, 13, '#2f6b2a'], [x + 4, y + 2, 5, 5, '#4d9440'], [x + 10, y + 8, 3, 3, '#4d9440'])
    } else if (scene === 1) {
      out.push([x + 1, y + 13, 14, 10, '#38322d'], [x + 3, y + 9, 10, 12, '#6e6458'], [x + 4, y + 10, 5, 4, '#8d8273'], [x + 10, y + 17, 4, 4, '#544b42'])
    } else if (scene === 2) {
      out.push([x + 2, y + 6, 12, 18, '#6b7389'], [x + 4, y + 4, 8, 3, '#6b7389'], [x + 2, y + 21, 12, 3, '#3b4053'], [x + 7, y + 8, 2, 9, '#2a2d3b'], [x + 5, y + 10, 6, 2, '#2a2d3b'], [x + 3, y + 6, 1, 14, '#8b95ad'])
    } else {
      out.push([x, y + 14, 16, 9, '#7a1f0c'], [x + 1, y + 15, 14, 7, '#e2481a'], [x + 3, y + 16, 8, 4, '#ff9a2a'], [x + 5, y + 17, 3, 2, '#ffe06a'])
    }
  }
  deco(2, 22); deco(142, 20); deco(1, 78); deco(143, 80)

  return out
}
