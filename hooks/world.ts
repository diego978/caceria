import type { GameEvent, Gear, Kind, MonsterId, PetId } from '../types'
import { heroArt, MAP_H, MONSTER_ART, PET_ART } from './art'
import type { Px, Sprite } from './art'
import { RARITY, SPELLS } from './rules'

export type Label = { x: number; y: number; text: string; color: string; isBold?: boolean }
export type View = {
  events: readonly GameEvent[]
  fight: { monster: MonsterId; name: string; left: number; isBoss: boolean } | null
  gear: Gear
  level: number
  life: number
  isCasting: boolean
  castKind: Kind
  combo: number
  pet: PetId | null
  scene: number
}
type Bit = { x: number; y: number; vx: number; vy: number; g: number; life: number; size: number; color: string }
type Float = { x: number; y: number; t: number; text: string; color: string; isBig: boolean }
export type World = {
  clock: number
  seen: number
  queue: GameEvent[]
  now: GameEvent | null
  t: number
  monster: MonsterId | null
  /** Vida que muestra la barra; persigue a la real. */
  bar: number
  goal: number
  corpse: number
  isBoss: boolean
  shake: number
  flash: number
  /** Rayo de tormenta: cuánto falta para el próximo. */
  storm: number
  bits: Bit[]
  floats: Float[]
  stains: Px[]
  words: { text: string; t: number } | null
}

const HERO = { x: 46, y: 90 }
const FOE = { x: 114, y: 90 }
const LENGTH: Record<GameEvent['type'], number> = {
  aparece: 0.7, golpe: 0.62, bloqueo: 0.45, herida: 0.6, pocion: 0.7, muere: 1.5, huye: 0.8, nivel: 1.8,
  ulti: 2, mascota: 0.4, cofre: 2, logro: 1.7, toque: 0.16, furia: 1.1,
}
const HIT_AT = 0.3
const BLOOD: Record<MonsterId, string> = {
  rata: '#a3201c', arana: '#6ccb2f', esqueleto: '#cfc4a4', orco: '#a3201c', ciclope: '#a3201c', liche: '#5af0d2', dragon: '#a3201c', demonio: '#ff8a1f',
}

const FALL = 0.32
const METEORS = Array.from({ length: 13 }, (_, i) => ({
  at: 0.25 + i * 0.075,
  x: 84 + ((i * 29) % 62),
  y: 66 + ((i * 17) % 30),
}))

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function createWorld(view: View): World {
  const last = view.events[view.events.length - 1]?.id ?? 0

  return {
    clock: 0, seen: last, queue: [], now: null, t: 0,
    monster: view.fight?.monster ?? null, bar: view.fight?.left ?? 1, goal: view.fight?.left ?? 1,
    corpse: 0, isBoss: view.fight?.isBoss ?? false, shake: 0, flash: 0, storm: 5, bits: [], floats: [], stains: [], words: null,
  }
}

function burst(w: World, x: number, y: number, n: number, speed: number, colors: readonly string[], g = 120, life = 0.6) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ((i * 7) % 5) * 0.3 + w.clock
    const v = speed * (0.4 + ((i * 37) % 60) / 100)
    w.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, g, life: life * (0.6 + ((i * 17) % 40) / 100), size: i % 3 ? 1 : 2, color: colors[i % colors.length] ?? '#ffffff' })
  }
}

const float = (w: World, x: number, y: number, text: string, color: string, isBig = false) => {
  w.floats.push({ x: x + [0, 8, -8][w.floats.length % 3]!, y, t: 0, text, color, isBig })
}

function begin(w: World, e: GameEvent) {
  if (e.type === 'aparece') {
    w.monster = e.monster ?? 'rata'
    w.bar = w.goal = 1
    w.corpse = 0
    w.stains = []
    w.isBoss = e.isBoss === true
    if (w.isBoss) w.shake = 9
    burst(w, FOE.x, FOE.y - 12, 26, 50, ['#ffffff', '#b8c4ff', '#7d8cff'], -20, 0.8)
  }
  if (e.type === 'golpe' && e.kind) w.words = { text: SPELLS[e.kind].words, t: 0 }
  if (e.type === 'ulti') w.words = { text: '¡cataclismus totalis!', t: 0 }
  if (e.type === 'muere') w.words = { text: '¡golpe final!', t: 0 }
}

/** Lo que pasa justo cuando el golpe llega. */
function land(w: World, e: GameEvent) {
  const body = FOE.y - 16
  if (e.type === 'golpe') {
    w.goal = e.left ?? w.goal
    float(w, FOE.x + 15, body - 8, `${e.amount ?? 0}${e.isCrit ? '!' : ''}`, e.isCrit ? '#ffd23b' : '#ff5a4a', e.isCrit)
    if (e.isCrit) w.shake = 5
    const blood = BLOOD[w.monster ?? 'rata']
    const color: Record<Kind, readonly string[]> = {
      flecha: [blood], espada: [blood, blood, '#ffffff'], fuego: ['#ffe06a', '#ff8a2a', '#d8341c'],
      hielo: ['#e8fbff', '#8fdcff', '#4aa8e8'], aliado: ['#fff6c8', '#ffd86a'], rayo: ['#f3e0ff', '#b06cff', '#7a3bff'],
    }
    burst(w, FOE.x, body, e.isCrit ? 34 : 18, e.isCrit ? 85 : 58, color[e.kind ?? 'espada'])
    if (w.stains.length < 12) {
      const n = w.stains.length
      w.stains.push([FOE.x - 16 + ((n * 17) % 33), FOE.y - 2 + ((n * 7) % 9), 3 + (n % 3), 1 + (n % 2), blood])
    }
  }
  if (e.type === 'bloqueo') {
    float(w, FOE.x + 15, body - 8, '0', '#d4dcea')
    burst(w, FOE.x - 12, body, 10, 40, ['#ffffff', '#c5cddb'])
  }
  if (e.type === 'herida') {
    float(w, HERO.x, HERO.y - 34, `${e.amount ?? 0}`, '#ff5a4a')
    w.shake = w.isBoss ? 8 : 4
    burst(w, HERO.x, HERO.y - 12, 16, 55, ['#ff5a4a', '#a3201c'])
  }
  if (e.type === 'pocion') {
    float(w, HERO.x, HERO.y - 34, `+${e.amount ?? 0}`, '#5af07a')
    burst(w, HERO.x, HERO.y - 6, 20, 36, ['#5af07a', '#c8ffd4', '#e23b6b'], -50, 0.9)
  }
  if (e.type === 'muere') {
    w.goal = 0
    w.shake = w.isBoss ? 14 : 8
    w.flash = w.isBoss ? 0.12 : 0.06
    float(w, FOE.x + 15, body - 8, `${e.amount ?? 0}!`, '#ffd23b', true)
    burst(w, FOE.x, body, 46, 100, ['#ffffff', '#ffe06a', '#ff8a2a', BLOOD[w.monster ?? 'rata']], 90, 0.9)
  }
  if (e.type === 'furia') {
    w.goal = e.left ?? 1
    w.shake = 9
    burst(w, FOE.x, FOE.y - 14, 34, 80, ['#ff4a3a', '#ff9a2a', '#7a0f0c'], -30, 0.9)
  }
  if (e.type === 'toque') {
    w.goal = e.left ?? w.goal
    float(w, FOE.x + 12, body - 6, `${e.amount ?? 0}`, '#ffffff')
  }
  if (e.type === 'mascota') {
    w.goal = e.left ?? w.goal
    float(w, FOE.x - 14, body - 6, `${e.amount ?? 0}`, '#8fe8ff')
    burst(w, FOE.x - 6, body + 4, 10, 45, ['#ffffff', '#8fe8ff'])
  }
  if (e.type === 'cofre') burst(w, 82, FOE.y - 8, 26, 60, [RARITY[e.amount ?? 0] ?? '#ffffff', '#f0c23a', '#fff6c8'], 110, 0.9)
  if (e.type === 'logro') burst(w, 80, 40, 30, 80, ['#ffd23b', '#ff6b9a', '#6fe0ff', '#8dff7a'], 60, 1.2)
  if (e.type === 'nivel') burst(w, HERO.x, HERO.y - 14, 44, 70, ['#fff6c8', '#ffd23b', '#ffffff'], -10, 1.2)
}

export function stepWorld(w: World, view: View, dt: number) {
  w.clock += dt
  for (const e of view.events) {
    if (e.id <= w.seen) continue
    w.seen = e.id
    w.queue.push(e)
  }
  w.shake = Math.max(0, w.shake - dt * 16)
  w.flash = Math.max(0, w.flash - dt)
  if (view.scene === 2) {
    w.storm -= dt
    if (w.storm <= 0) {
      w.storm = 7 + ((w.seen * 13) % 9)
      w.flash = Math.max(w.flash, 0.05)
    }
  }
  // Si Claude va más rápido que la pelea, la pelea se apura.
  const isShow = w.now?.type === 'ulti' || w.now?.type === 'cofre' || w.now?.type === 'nivel' || w.now?.type === 'muere'
  const speed = 1 + Math.min(isShow ? 0.4 : 3, Math.max(0, w.queue.length - 1) * 0.5)
  if (!w.now && w.queue.length > 0) {
    w.now = w.queue.shift() ?? null
    w.t = 0
    if (w.now) begin(w, w.now)
  }
  if (w.now) {
    const at = HIT_AT * (w.now.type === 'muere' ? 1.4 : 1)
    const before = w.t
    w.t += dt * speed
    if (w.now.type === 'toque' ? before === 0 : before < at && w.t >= at) land(w, w.now)
    if (w.now.type === 'ulti') {
      for (const m of METEORS) {
        if (before < m.at + FALL && w.t >= m.at + FALL) {
          w.shake = 8
          burst(w, m.x, m.y, 9, 70, ['#fff3c4', '#ff8a2a', '#d8341c'], 160, 0.5)
        }
      }
      if (before < 1.45 && w.t >= 1.45) {
        w.goal = w.now.left ?? w.goal
        w.shake = 14
        w.flash = 0.1
        float(w, FOE.x, FOE.y - 34, `${w.now.amount ?? 0}!`, '#ffb02e', true)
      }
    }
    if (w.t >= LENGTH[w.now.type]) {
      if (w.now.type === 'cofre') w.corpse = 3
      if (w.now.type === 'muere' || w.now.type === 'huye') w.monster = null
      w.now = null
    }
  }
  w.corpse = Math.max(0, w.corpse - dt)
  w.bar += (w.goal - w.bar) * Math.min(1, dt * 9)
  for (const b of w.bits) {
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.vy += b.g * dt
    b.life -= dt
  }
  w.bits = w.bits.filter(b => b.life > 0).slice(-90)
  for (const f of w.floats) f.t += dt
  w.floats = w.floats.filter(f => f.t < 1.1)
  if (w.words) {
    w.words.t += dt
    if (w.words.t > 1.1) w.words = null
  }
}

/** Si hay algo que animar a pleno. */
export const isBusy = (w: World) => w.now !== null || w.queue.length > 0 || w.bits.length > 0 || w.floats.length > 0 || w.shake > 0

// ---- dibujo ----

function put(out: Px[], s: Sprite, x: number, y: number, sy = 1, tint?: string, sx = 1) {
  const left = x - (s.w * sx) / 2
  for (const [px, py, pw, ph, c] of tint ? s.px.slice(0, s.base) : s.px) out.push([left + px * sx, y - (s.h - py) * sy, pw * sx, ph * sy, tint ?? c])
}

const DIGITS: Record<string, readonly string[]> = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '011', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'], x: ['000', '101', '010', '101', '000'], '+': ['000', '010', '111', '010', '000'], '!': ['010', '010', '010', '000', '010'],
}

function digits(out: Px[], f: Float) {
  const u = f.isBig ? 2 : 1.4
  const pop = f.t < 0.12 ? mix(0.5, 1.25, f.t / 0.12) : 1
  const s = u * pop
  const x0 = f.x - (f.text.length * 4 * s) / 2
  const y0 = f.y - 16 * Math.sqrt(clamp(f.t / 1.1))
  const face: Px[] = []
  ;[...f.text].forEach((c, i) => {
    DIGITS[c]?.forEach((row, r) => {
      for (const m of row.matchAll(/1+/g)) {
        const x = x0 + (i * 4 + (m.index ?? 0)) * s
        const y = y0 + r * s
        out.push([x - 0.7, y - 0.7, m[0].length * s + 1.4, s + 1.4, '#120d0b'])
        face.push([x, y, m[0].length * s, s + 0.1, f.color])
      }
    })
  })
  out.push(...face)
}

function bar(out: Px[], x: number, y: number, part: number) {
  const p = clamp(part)
  const color = p > 0.6 ? '#3fd34a' : p > 0.3 ? '#e8c12f' : p > 0.12 ? '#e2661f' : '#d02a20'
  out.push([x - 14, y, 28, 4, '#120d0b'], [x - 13, y + 1, Math.max(0.5, 26 * p), 2, color])
}

function projectile(out: Px[], kind: Kind, f: number, clock: number) {
  const x = mix(HERO.x + 18, FOE.x - 8, f)
  const y = HERO.y - 16 - Math.sin(f * Math.PI) * (kind === 'flecha' ? 7 : 2)
  if (kind === 'flecha') out.push([x - 9, y, 10, 1, '#8a5c30'], [x + 1, y - 1, 3, 3, '#dfe6f2'], [x - 11, y - 1, 3, 1, '#ffffff'], [x - 11, y + 1, 3, 1, '#ffffff'])
  if (kind === 'fuego') {
    for (let i = 0; i < 6; i++) out.push([x - i * 3.4 - 1, y - 2 + Math.sin(clock * 40 + i) * 1.5, 5 - i * 0.6, 5 - i * 0.6, i < 2 ? '#ffe06a' : i < 4 ? '#ff8a2a' : '#c8321a'])
    out.push([x - 1, y - 3, 6, 7, '#ff8a2a'], [x, y - 2, 4, 5, '#fff3c4'])
  }
  if (kind === 'hielo') out.push([x - 12, y, 6, 1, '#8fdcff'], [x - 7, y - 1, 9, 3, '#8fdcff'], [x - 5, y - 2, 5, 5, '#4aa8e8'], [x - 4, y - 1, 5, 2, '#e8fbff'], [x + 2, y, 4, 1, '#ffffff'])
}

function strikeArt(out: Px[], kind: Kind, t: number, clock: number) {
  const f = clamp(t / HIT_AT)
  const after = (t - HIT_AT) / 0.3
  if (f < 1 && (kind === 'flecha' || kind === 'fuego' || kind === 'hielo')) projectile(out, kind, f, clock)
  if (after < 0 || after > 1) return
  const cx = FOE.x
  const cy = FOE.y - 15
  if (kind === 'espada') {
    // Medialuna del espadazo.
    for (let i = 0; i < 16; i++) {
      const a = -1.9 + (i / 15) * 2.9
      if (i / 15 > after * 2.6 || i / 15 < after * 1.6 - 0.6) continue
      const thick = 1 + Math.sin((i / 15) * Math.PI) * 4
      out.push([cx - 5 + Math.cos(a) * 19 - thick / 2, cy + Math.sin(a) * 19 - thick / 2, thick, thick, i % 4 ? '#ffffff' : '#cfe2ff'])
    }
  }
  if (kind === 'fuego' || kind === 'hielo') {
    // Explosión en área, casilla por casilla.
    const tones = kind === 'fuego' ? ['#fff3c4', '#ffb23a', '#ff6a1f', '#a82a14'] : ['#ffffff', '#bff0ff', '#6cc4f5', '#2f78c0']
    for (let gx = -1; gx <= 1; gx++) {
      for (let gy = -1; gy <= 1; gy++) {
        const far = Math.abs(gx) + Math.abs(gy)
        const k = after * 1.5 - far * 0.2
        if (k < 0 || k > 1) continue
        const r = 9 * Math.sin(k * Math.PI) + 1
        const x = cx + gx * 14
        const y = cy + 5 + gy * 11
        const n = Math.min(2, Math.floor(k * 3))
        out.push([x - r / 2, y - r / 2 - 1, r, r + 2, tones[n + 1]!], [x - r / 2 - 1, y - r / 4, r + 2, r / 2, tones[n + 1]!], [x - r / 4, y - r / 4, r / 2, r / 2, tones[n]!])
      }
    }
  }
  if (kind === 'rayo') {
    let x = cx - 6
    for (let i = 0; i < 9; i++) {
      const to = cx + Math.sin(i * 5.1 + Math.floor(clock * 24)) * 7
      const y = cy - 38 + i * 6
      if (after > 0.75) break
      out.push([Math.min(x, to) - 1, y, Math.abs(to - x) + 4, 2, '#b06cff'], [to - 1, y, 4, 7, '#b06cff'], [to, y, 2, 7, '#ffffff'])
      x = to
    }
  }
  if (kind === 'aliado') {
    const w = 20 * (1 - after)
    out.push([cx - w / 2 - 2, 0, w + 4, FOE.y - 2, '#ffd86a'], [cx - w / 2, 0, w, FOE.y, '#fff6c8'])
  }
}

/** Lluvia, luciérnagas, gotas o brasas, según el lugar. */
function weather(out: Px[], scene: number, clock: number) {
  for (let i = 0; i < (scene === 2 ? 22 : 12); i++) {
    const f = (clock * (scene === 2 ? 1.7 : 0.16 + (i % 3) * 0.05) + i * 0.381) % 1
    const x = (i * 47 + 13) % 160
    if (scene === 0) {
      const glow = Math.sin(clock * 3 + i * 1.9)
      if (glow > 0) out.push([x + Math.sin(clock + i) * 9, 34 + ((i * 23) % 62) + Math.cos(clock * 0.8 + i) * 5, glow > 0.6 ? 2 : 1, glow > 0.6 ? 2 : 1, '#e8ff8a'])
    }
    if (scene === 1 && i < 6) out.push([x, 24 + f * f * 78, 1, 3, '#7fb4c9'])
    if (scene === 2) out.push([x - f * 14, f * 104, 1, 5, '#8fa6d6'])
    if (scene === 3) out.push([x + Math.sin(clock * 2 + i) * 5, 104 - f * 100, f < 0.5 ? 2 : 1, f < 0.5 ? 2 : 1, f < 0.4 ? '#ffb23a' : '#c8421a'])
  }
}

function ultimate(out: Px[], t: number) {
  for (const m of METEORS) {
    const f = (t - m.at) / FALL
    if (f < 0) continue
    if (f < 1) {
      const x = m.x + 46 * (1 - f)
      const y = m.y - 92 * (1 - f)
      for (let i = 5; i > 0; i--) out.push([x + i * 3.4, y - i * 6.6, 7 - i, 7 - i, i > 3 ? '#a82a14' : i > 1 ? '#ff6a1f' : '#ffb23a'])
      out.push([x - 3, y - 3, 9, 9, '#ff8a2a'], [x - 1, y - 1, 6, 6, '#fff3c4'], [x + 2, y + 2, 3, 3, '#7a3a1c'])
    } else if (f < 2) {
      const r = 5 + (f - 1) * 14
      out.push([m.x - r / 2, m.y - r / 3, r, r / 1.5, f < 1.4 ? '#ffb23a' : '#c8321a'], [m.x - r / 4, m.y - r / 6, r / 2, r / 3, '#fff3c4'])
    }
  }
}

function chest(out: Px[], labels: Label[], e: GameEvent, t: number) {
  const x = 82
  const fall = clamp(t / 0.25)
  const y = FOE.y - (1 - fall * fall) * 50
  const color = RARITY[e.amount ?? 0] ?? '#ffffff'
  const isOpen = t > HIT_AT
  if (isOpen) {
    const k = clamp((t - HIT_AT) / 0.2) * (1 - clamp((t - 1.6) / 0.4))
    for (let i = -2; i <= 2; i++) out.push([x + i * 7 * k - 1.5, y - 48 + Math.abs(i) * 7, 3, 38 - Math.abs(i) * 7, i % 2 ? '#fff6c8' : color])
  }
  out.push([x - 10, y - 9, 20, 10, '#17120f'], [x - 9, y - 8, 18, 8, '#8a5c30'], [x - 9, y - 4, 18, 1, '#5a3a22'], [x - 1, y - 7, 3, 4, '#f0c23a'])
  if (isOpen) out.push([x - 10, y - 17, 20, 6, '#17120f'], [x - 9, y - 16, 18, 4, '#6e4622'], [x - 8, y - 11, 16, 3, '#fff6c8'])
  else out.push([x - 10, y - 14, 20, 6, '#17120f'], [x - 9, y - 13, 18, 4, '#a87038'])
  if (isOpen) labels.push({ x, y: 30, text: e.text ?? '', color, isBold: true })
}

/** El combo, arriba a la izquierda: crece y se calienta. */
function comboArt(out: Px[], w: World, combo: number) {
  if (combo < 2) return
  const color = combo >= 30 ? '#ff5ad2' : combo >= 20 ? '#ff4a3a' : combo >= 10 ? '#ff9a2a' : combo >= 5 ? '#ffd23b' : '#ffffff'
  const text = `x${combo}`
  digits(out, { x: 4 + text.length * 4, y: 5, t: 0.13, text, color, isBig: true })
  const next = combo % 10
  out.push([4, 18, 26, 3, '#120d0b'], [5, 19, 24 * (next / 10), 1, color])
}

/** Tope de cajas por cuadro: la app desmonta un dibujo de más de 100.000 caracteres. */
export const MAX_BOXES = 560

export function drawWorld(w: World, view: View): { px: Px[]; labels: Label[] } {
  const out: Px[] = [...w.stains]
  const labels: Label[] = []
  const e = w.now
  const t = w.t
  const hero = heroArt(view.gear)
  const isEnd = e?.type === 'muere'
  const big = w.isBoss ? 1.42 : 1
  // Lo que se puede sacar si el cuadro viene muy cargado.
  const soft = new Set<Px>()
  const soften = (from: number) => out.slice(from).forEach(p => soft.add(p))
  weather(out, view.scene, w.clock)
  soften(0)
  const isMelee = isEnd || (e?.type === 'golpe' && e.kind === 'espada')
  const reach = isEnd ? HIT_AT * 1.4 : HIT_AT

  // Antorchas del muro.
  for (const [i, x] of [38, 80, 122].entries()) {
    const f = Math.sin(w.clock * 11 + i * 2) + Math.sin(w.clock * 17 + i)
    out.push([x - 1, 12, 3, 7, '#5a3a22'], [x - 2, 7 - f * 0.6, 5, 6, '#ff8a2a'], [x - 1, 5 - f, 3, 7, '#ffd23b'], [x, 9, 1, 3, '#fff6d8'])
  }

  // El héroe: respira, embiste, tiembla o festeja.
  let hx = HERO.x
  let hy = HERO.y - Math.abs(Math.sin(w.clock * 2.4)) * 0.8
  if (isMelee) {
    const go = t < reach ? clamp(t / reach) ** 2 : 1 - clamp((t - reach) / 0.25)
    hx += go * 34
    hy -= Math.sin(go * Math.PI) * (isEnd ? 20 : 8)
  }
  let heroTint: string | undefined
  if (e?.type === 'herida' && t > HIT_AT) {
    hx += Math.sin(t * 70) * 2 - 3 * (1 - clamp((t - HIT_AT) / 0.3))
    if (t < HIT_AT + 0.1) heroTint = '#ffd0c8'
  }
  if (e?.type === 'nivel') hy -= Math.abs(Math.sin(t * 7)) * 7
  if (!w.monster && !e && w.corpse <= 0) {
    // Fogata mientras espera el próximo pedido.
    const f = Math.sin(w.clock * 9)
    out.push([72, 86, 16, 3, '#5a3a22'], [75, 84, 10, 3, '#7d5532'], [75, 77 - f, 10, 9, '#e2481a'], [77, 74 - f * 1.6, 6, 11, '#ff9a2a'], [79, 79 - f, 3, 6, '#ffe06a'])
  }
  out.push([hx - 12, HERO.y - 1, 24, 2, '#1c1712'])

  if (view.isCasting && !e && w.monster) {
    // Runas girando mientras una herramienta está corriendo.
    const tone = { flecha: '#c8e89a', espada: '#ffffff', fuego: '#ff9a2a', hielo: '#8fdcff', aliado: '#ffe58a', rayo: '#b06cff' }[view.castKind]
    for (let i = 0; i < 8; i++) {
      const a = w.clock * 4 + (i / 8) * Math.PI * 2
      out.push([hx + Math.cos(a) * 20 - 1, HERO.y - 3 + Math.sin(a) * 6, 2, 2, tone])
    }
  }
  if (e?.type === 'nivel') {
    const k = 1 - clamp(t / 1.6)
    out.push([hx - 15 * k - 1, 0, 30 * k + 2, HERO.y, '#ffd23b'], [hx - 11 * k, 0, 22 * k, HERO.y, '#fff6c8'])
  }

  // La criatura.
  if (w.monster) {
    const art = MONSTER_ART[w.monster]
    let x = FOE.x
    const breath = Math.sin(w.clock * 3)
    let y = FOE.y
    let sy = 1 + breath * 0.012
    let tint: string | undefined
    if (e?.type === 'aparece') {
      sy = clamp(t / 0.4)
      if (t < 0.35) tint = '#c9d2ff'
    }
    if ((e?.type === 'golpe' || isEnd) && t > reach) {
      x += Math.sin(t * 80) * 3 * (1 - clamp((t - reach) / 0.3))
      if (t < reach + 0.09) tint = '#ffffff'
    }
    if (e?.type === 'furia') {
      x += Math.sin(t * 60) * 1.5
      if (t > HIT_AT && t < 0.6) tint = '#d8281c'
    }
    if (e?.type === 'herida') x -= Math.sin(clamp(t / 0.5) * Math.PI) * 36
    if (isEnd && t > 0.6) {
      sy = 1 - clamp((t - 0.6) / 0.6) * 0.85
      if (Math.floor(t * 14) % 2) tint = '#ffb0a0'
    }
    if (e?.type === 'huye') x += clamp(t / 0.8) ** 2 * 80
    if (e?.type === 'ulti' && t > 0.4 && t < 1.7) x += Math.sin(t * 90) * 2
    if (e?.type === 'mascota' && t > HIT_AT) x += Math.sin(t * 90)
    if (w.isBoss) {
      // Llamas que suben detrás del jefe.
      const start = out.length
      for (let i = 0; i < 26; i++) {
        const f = (w.clock * (0.7 + (i % 4) * 0.13) + i * 0.27) % 1
        const wide = (1 - f) * 4 + 1
        out.push([x - 26 + ((i * 19) % 52) - wide / 2, y - f * 48, wide, wide * 1.4, f < 0.3 ? '#ffb23a' : f < 0.6 ? '#e2481a' : '#7a1f16'])
      }
      soften(start)
    }
    const wideShadow = art.w * big * 0.8
    out.push([x - wideShadow / 2, y - 1, wideShadow, 3, '#1c1712'])
    if (sy > 0.03) put(out, art, x, y, sy * big, tint, big)
    if (!isEnd || t < 0.6) {
      bar(out, x, y - art.h * big - 5, w.bar)
      if (e?.type === 'furia') labels.push({ x: 80, y: 28, text: '¡¡ FURIA !!', color: '#ff4a3a', isBold: true })
      else if (view.fight && !(e?.type === 'aparece' && w.isBoss)) labels.push({ x: w.isBoss ? 114 : x, y: y - art.h * big - 14, text: view.fight.name, color: w.isBoss ? '#ff6a5a' : '#7dff8a', isBold: w.isBoss })
    }
  } else if (w.corpse > 0) {
    out.push([FOE.x - 9, FOE.y - 3, 18, 4, '#d8cda9'], [FOE.x - 5, FOE.y - 6, 9, 5, '#ece3cb'], [FOE.x - 3, FOE.y - 5, 2, 2, '#17120f'], [FOE.x + 1, FOE.y - 5, 2, 2, '#17120f'])
    for (let i = 0; i < 4; i++) out.push([FOE.x + 10 + i * 4, FOE.y - 1 - (i % 2) * 3, 3, 3, Math.sin(w.clock * 6 + i * 2) > 0.5 ? '#fff6c8' : '#f0c23a'])
  }

  put(out, hero, hx + 2, hy, 1, heroTint)
  if (view.pet) {
    // La mascota flota o salta detrás, y se lanza cuando le toca.
    const go = e?.type === 'mascota' ? Math.sin(clamp(t / 0.4) * Math.PI) : 0
    const isFlying = view.pet !== 'lobo'
    const py = HERO.y + 8 - (isFlying ? 9 + Math.sin(w.clock * 3) * 3 : Math.abs(Math.sin(w.clock * 4)) * 2)
    out.push([17 + go * 78, HERO.y + 7, 10, 2, '#1c1712'])
    put(out, PET_ART[view.pet], 22 + go * 78, py - go * 12)
  }
  bar(out, hx, hy - 34, view.life)
  if (e?.type === 'golpe' && e.kind) strikeArt(out, e.kind, t, w.clock)
  if (isEnd) strikeArt(out, 'espada', t - reach + HIT_AT, w.clock)
  if (e?.type === 'ulti') {
    const from = out.length
    ultimate(out, t)
    soften(from)
  }
  if (e?.type === 'cofre') chest(out, labels, e, t)
  comboArt(out, w, view.combo)
  const start = out.length
  for (const b of w.bits) out.push([b.x, b.y, b.size, b.size, b.color])
  soften(start)
  for (const f of w.floats) digits(out, f)

  if (e?.type !== 'logro') labels.push({ x: hx, y: hy - 43, text: `Claude [${view.level}]`, color: '#7dff8a' })
  const isSign = e?.type === 'logro' || (e?.type === 'aparece' && w.isBoss)
  if (w.words && !isSign) labels.push({ x: HERO.x, y: HERO.y - 60 - w.words.t * 3, text: w.words.text, color: '#ff9a3a', isBold: true })
  if (e?.type === 'nivel') labels.push({ x: 80, y: 28, text: `¡NIVEL ${e.amount ?? ''}!`, color: '#ffffff', isBold: true })
  if (e?.type === 'logro') {
    out.push([18, 27, 124, 24, '#17120f'], [19, 28, 122, 22, '#e0a92e'], [21, 30, 118, 18, '#3a2a14'])
    labels.push({ x: 80, y: 30, text: '★ LOGRO ★', color: '#ffd23b', isBold: true }, { x: 80, y: 39, text: e.text ?? '', color: '#ffffff' })
  }
  if (e?.type === 'aparece' && w.isBoss) out.push([0, 26, 160, 13, '#7a0f0c'])
  if (e?.type === 'aparece' && w.isBoss) labels.push({ x: 80, y: 28, text: '¡¡ JEFE !!', color: '#ffe06a', isBold: true })
  if (!w.monster && !e && w.corpse <= 0) labels.push({ x: 80, y: 28, text: 'Esperando el próximo pedido…', color: '#e8dcc0' })

  // Solo el borde se ilumina: nada de pantallazos blancos, que hacen mal a la vista.
  if (w.flash > 0) out.push([0, 0, 160, 3, '#fff8e2'], [0, MAP_H - 3, 160, 3, '#fff8e2'], [0, 0, 3, MAP_H, '#fff8e2'], [157, 0, 3, MAP_H, '#fff8e2'])

  // Nada se sale del mapa, ni cuando tiembla.
  const dx = Math.sin(w.clock * 91) * w.shake * 0.35
  const dy = Math.cos(w.clock * 77) * w.shake * 0.25
  let extra = out.length - MAX_BOXES
  const px = out
    .filter(p => !(extra > 0 && soft.has(p) && extra-- > 0))
    .map(([x0, y0, pw, ph, c]) => {
      const x = x0 + dx
      const y = y0 + dy
      const a = clamp(x, 0, 160)
      const b = clamp(y, 0, MAP_H)
      return [a, b, clamp(x + pw, 0, 160) - a, clamp(y + ph, 0, MAP_H) - b, c] as const
    })
    .filter(p => p[2] > 0 && p[3] > 0)

  return { px, labels }
}
