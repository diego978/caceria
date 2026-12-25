import type { Fight, Game, GameEvent, Gear, Hero, Kind, LogLine, MonsterId, PetId, Slot } from '../types'

export type Monster = { name: string; article: 'El' | 'La'; level: number; hp: number; exp: number; gold: number; scene: number }

export const MONSTERS: Record<MonsterId, Monster> = {
  rata: { name: 'Rata de alcantarilla', article: 'La', level: 1, hp: 60, exp: 35, gold: 8, scene: 1 },
  arana: { name: 'Araña venenosa', article: 'La', level: 2, hp: 110, exp: 55, gold: 14, scene: 0 },
  esqueleto: { name: 'Esqueleto', article: 'El', level: 4, hp: 170, exp: 80, gold: 24, scene: 2 },
  orco: { name: 'Orco guerrero', article: 'El', level: 6, hp: 260, exp: 120, gold: 40, scene: 0 },
  ciclope: { name: 'Cíclope', article: 'El', level: 9, hp: 380, exp: 180, gold: 60, scene: 1 },
  liche: { name: 'Liche', article: 'El', level: 13, hp: 520, exp: 260, gold: 95, scene: 2 },
  dragon: { name: 'Dragón', article: 'El', level: 17, hp: 800, exp: 400, gold: 150, scene: 3 },
  demonio: { name: 'Demonio', article: 'El', level: 24, hp: 1300, exp: 700, gold: 260, scene: 3 },
}

/** Cada quinta criatura es un jefe. */
export const BOSS_EVERY = 5
const BOSSES: Record<MonsterId, string> = {
  rata: 'Roedorio, Rey Cloaca', arana: 'Madre Telaraña', esqueleto: 'Don Huesos', orco: 'Caudillo Grumak',
  ciclope: 'Ojo del Abismo', liche: 'Archiliche Morvak', dragon: 'Ignarok, el Ancestral', demonio: 'Azgorr, Fin de Todo',
}

export const PETS: Record<PetId, { name: string; price: number; base: number }> = {
  lobo: { name: 'Lobito', price: 120, base: 8 },
  fantasma: { name: 'Fantasmín', price: 350, base: 14 },
  dragoncito: { name: 'Dragoncito', price: 900, base: 24 },
  fenix: { name: 'Fénix', price: 2200, base: 40 },
}

export const RARITY = ['#e6e6e6', '#e6e6e6', '#6fb1ff', '#c084ff', '#ffb02e'] as const

const FEATS: readonly { id: string; name: string; has: (hero: Hero) => boolean }[] = [
  { id: 'sangre', name: 'Primera sangre', has: h => h.kills >= 1 },
  { id: 'diez', name: 'Cazador: 10 criaturas', has: h => h.kills >= 10 },
  { id: 'cincuenta', name: 'Exterminador: 50 criaturas', has: h => h.kills >= 50 },
  { id: 'jefe', name: 'Matajefes', has: h => h.bosses >= 1 },
  { id: 'jefes', name: 'Terror de los jefes: 10', has: h => h.bosses >= 10 },
  { id: 'combo', name: 'Imparable: combo x10', has: h => h.record >= 10 },
  { id: 'combazo', name: 'Una locura: combo x50', has: h => h.record >= 50 },
  { id: 'nivel', name: 'Aventurero: nivel 10', has: h => levelOf(h.exp) >= 10 },
  { id: 'leyenda', name: 'Leyenda: nivel 25', has: h => levelOf(h.exp) >= 25 },
  { id: 'amigo', name: 'Mejor amigo', has: h => h.pets.length > 0 },
  { id: 'epico', name: 'Vestido para matar', has: h => SLOTS.every(slot => h.gear[slot] >= 3) },
  { id: 'rico', name: 'Forrado: 2000 de oro', has: h => h.gold >= 2000 },
]
export const FEAT_COUNT = FEATS.length

export const GEAR: Record<Slot, readonly string[]> = {
  arma: ['Palo', 'Espada corta', 'Espada de acero', 'Espada llameante', 'Filo del dragón'],
  armadura: ['Remera gastada', 'Coraza de cuero', 'Cota de malla', 'Armadura de placas', 'Escamas de dragón'],
  casco: ['Sin casco', 'Gorro de cuero', 'Casco de hierro', 'Casco con cuernos', 'Corona dorada'],
  escudo: ['Sin escudo', 'Tapa de olla', 'Escudo de madera', 'Escudo de acero', 'Escudo del guardián'],
}
export const SLOTS: readonly Slot[] = ['arma', 'armadura', 'casco', 'escudo']

/** El hechizo que grita el héroe y el daño base de cada tipo de golpe. */
export const SPELLS: Record<Kind, { words: string; base: number; verb: string }> = {
  flecha: { words: 'ojus certus', base: 16, verb: 'un flechazo' },
  espada: { words: 'filus maximus', base: 34, verb: 'un espadazo' },
  fuego: { words: 'fogata brutalis', base: 28, verb: 'una bola de fuego' },
  hielo: { words: 'fresquitus', base: 24, verb: 'una lanza de hielo' },
  aliado: { words: 'amigus veni', base: 40, verb: 'un aliado invocado' },
  rayo: { words: 'chispum', base: 22, verb: 'un rayo' },
}

export const FIRST_HERO: Hero = { exp: 0, gold: 0, kills: 0, gear: { arma: 0, armadura: 0, casco: 0, escudo: 0 }, bosses: 0, record: 0, pets: [], pet: null, feats: [] }

export const expFor = (level: number) => 50 * level * (level - 1)
export const levelOf = (exp: number) => Math.floor((1 + Math.sqrt(1 + (4 * Math.max(0, exp)) / 50)) / 2)
export const maxHp = (level: number) => 150 + 15 * (level - 1)

export function kindOf(tool: string): Kind {
  if (/^(Read|Grep|Glob|LS|NotebookRead|ToolSearch)$/.test(tool)) return 'flecha'
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) return 'espada'
  if (/^(Bash|PowerShell|Monitor)$/.test(tool)) return 'fuego'
  if (/^Web|browser|chrome/i.test(tool)) return 'hielo'
  if (/^(Agent|Task|SendMessage)$/.test(tool)) return 'aliado'

  return 'rayo'
}

const between = (roll: number, a: number, b: number) => Math.round(a + (b - a) * roll)

function event(game: Game, e: Omit<GameEvent, 'id'>): Game {
  const seq = game.seq + 1

  return { ...game, seq, events: [...game.events, { ...e, id: seq }].slice(-22) }
}

const say = (game: Game, at: string, tone: LogLine['tone'], text: string): Game =>
  ({ ...game, log: [...game.log, { at, tone, text }].slice(-40) })

export const titleOf = (fight: Pick<Fight, 'monster' | 'isBoss'>) => (fight.isBoss ? BOSSES[fight.monster] : MONSTERS[fight.monster].name)

/** "El orco", "la rata", o el nombre propio si es un jefe. */
function the(fight: Fight, isStart = false) {
  const { article, name } = MONSTERS[fight.monster]
  if (fight.isBoss) return BOSSES[fight.monster]

  return `${isStart ? article : article.toLowerCase()} ${name.toLowerCase()}`
}

/** Empieza un pedido: aparece una criatura acorde al nivel. */
export function spawn(game: Game, at: string, roll: () => number): Game {
  const level = levelOf(game.hero.exp)
  const ids = Object.keys(MONSTERS) as MonsterId[]
  const near = ids.filter(id => MONSTERS[id].level <= level + 1).slice(-4)
  const monster = near[Math.min(near.length - 1, Math.floor(roll() * near.length))] ?? 'rata'
  const isBoss = (game.hero.kills + 1) % BOSS_EVERY === 0
  const max = Math.round(MONSTERS[monster].hp * (0.9 + roll() * 0.2) * (isBoss ? 2.4 : 1))
  const fight: Fight = { id: game.seq + 1, monster, hp: max, max, hits: 0, isBoss }
  const next = event({ ...game, fight, casting: 0 }, { type: 'aparece', monster, left: 1, isBoss })

  return isBoss
    ? say(next, at, 'dano', `¡JEFE! ${the(fight)} entró en la arena.`)
    : say(next, at, 'info', `¡Apareció ${the(fight)}!`)
}

/** Una herramienta anduvo: golpe. La criatura nunca muere antes de que Claude termine. */
export function strike(game: Game, kind: Kind, at: string, roll: () => number, isForcedCrit = false): Game {
  const { fight } = game
  if (!fight) return game
  const isCrit = isForcedCrit || roll() < 0.1
  const combo = game.combo + 1
  const power = (1 + levelOf(game.hero.exp) * 0.05 + game.hero.gear.arma * 0.2) * (1 + Math.min(combo, 25) * 0.03)
  const wanted = Math.round(SPELLS[kind].base * power * (0.7 + roll() * 0.6) * (isCrit ? 2 : 1))
  const floor = Math.ceil(fight.max * 0.06)
  const amount = Math.max(1, Math.min(wanted, fight.hp - floor))
  const hp = Math.max(floor, fight.hp - amount)
  let next = event(
    { ...game, combo, fight: { ...fight, hp, hits: fight.hits + 1 } },
    { type: 'golpe', kind, amount, isCrit, left: hp / fight.max, combo },
  )
  next = say(next, at, 'golpe', `${the(fight, true)} pierde ${amount} de vida por ${SPELLS[kind].verb}${isCrit ? ' CRÍTICO' : ''}.`)
  const { pet } = game.hero
  if (pet && roll() < 0.5) next = chip(next, 'mascota', Math.round(PETS[pet].base * power))
  if (combo % 10 === 0) {
    next = chip(next, 'ulti', Math.round(120 * power), combo)
    next = say(next, at, 'nivel', `¡COMBO x${combo}! Lluvia de meteoritos.`)
  }

  return rage(next, at)
}

/** Casi vencida y Claude sigue trabajando: se enfurece y recupera vida. */
function rage(game: Game, at: string): Game {
  const { fight } = game
  if (!fight || fight.hp > fight.max * 0.12) return game
  const hp = Math.round(fight.max * 0.75)
  const next = event({ ...game, fight: { ...fight, hp } }, { type: 'furia', left: hp / fight.max })

  return say(next, at, 'dano', `¡${the(fight, true)} entró en FURIA y recuperó vida!`)
}

/** Daño extra que tampoco mata antes de tiempo. */
function chip(game: Game, type: 'mascota' | 'ulti' | 'toque', wanted: number, combo?: number): Game {
  const { fight } = game
  if (!fight) return game
  const floor = Math.ceil(fight.max * 0.06)
  const amount = Math.max(1, Math.min(wanted, fight.hp - floor))
  const hp = Math.max(floor, fight.hp - amount)

  return event({ ...game, fight: { ...fight, hp } }, { type, amount, left: hp / fight.max, ...(combo ? { combo } : {}) })
}

/** Un clic de la persona sobre la criatura. */
export const poke = (game: Game, roll: () => number): Game => chip(game, 'toque', between(roll(), 2, 5 + levelOf(game.hero.exp)))

/** Una herramienta falló: la criatura pega. Nadie muere: hay pociones. */
export function hurt(game: Game, at: string, roll: () => number): Game {
  const { fight } = game
  if (!fight) return game
  const top = maxHp(levelOf(game.hero.exp))
  const guard = 1 - (game.hero.gear.armadura + game.hero.gear.escudo + game.hero.gear.casco) * 0.04
  const amount = Math.max(1, Math.round(top * (0.12 + roll() * 0.12) * guard * (fight.isBoss ? 1.4 : 1)))
  let next = event({ ...game, combo: 0, hp: Math.max(1, game.hp - amount) }, { type: 'herida', amount })
  next = say(next, at, 'dano', `Algo falló: ${the(fight)} te saca ${amount} de vida.${game.combo > 4 ? ` Se cortó el combo x${game.combo}.` : ''}`)
  if (next.hp > top * 0.25) return next
  const heal = Math.round(top * 0.5)
  next = event({ ...next, hp: Math.min(top, next.hp + heal) }, { type: 'pocion', amount: heal })

  return say(next, at, 'loot', `Tomaste una poción: +${heal} de vida. ¡Glup!`)
}

export function block(game: Game, at: string): Game {
  if (!game.fight) return game

  return say(event(game, { type: 'bloqueo' }), at, 'info', `${the(game.fight, true)} bloqueó el golpe: la acción no se permitió.`)
}

export type Prize = { exp: number; gold: number; slot: Slot | null; tier: number; isBoss: boolean; combo: number }

export function prizeOf(fight: Fight, hero: Hero, combo: number, roll: () => number): Prize {
  const m = MONSTERS[fight.monster]
  const slot = fight.isBoss || roll() < 0.4 ? (SLOTS[Math.floor(roll() * SLOTS.length)] ?? 'arma') : null
  const best = Math.min(4, 1 + Math.floor(levelOf(hero.exp) / 5))
  const tier = slot ? Math.max(1, Math.min(4, best + (fight.isBoss || roll() < 0.12 ? 1 : 0) - (roll() < 0.4 ? 1 : 0))) : 0

  const bonus = fight.isBoss ? 3 : 1

  return {
    exp: m.exp * bonus + Math.min(fight.hits, 60) * 5,
    gold: between(roll(), m.gold * 0.5, m.gold * 1.5) * bonus,
    slot, tier, isBoss: fight.isBoss, combo,
  }
}

/** Suma el premio al héroe guardado; lo repetido se vende. */
export function reward(hero: Hero, prize: Prize): Hero {
  const gear: Gear = { ...hero.gear }
  let gold = hero.gold + prize.gold
  if (prize.slot) {
    if (prize.tier > gear[prize.slot]) gear[prize.slot] = prize.tier
    else gold += prize.tier * 25
  }

  const next: Hero = {
    ...hero, exp: hero.exp + prize.exp, gold, kills: hero.kills + 1, gear,
    bosses: hero.bosses + (prize.isBoss ? 1 : 0), record: Math.max(hero.record, prize.combo),
  }

  return { ...next, feats: FEATS.filter(f => hero.feats.includes(f.id) || f.has(next)).map(f => f.id) }
}

/** Claude terminó: golpe final, botín y quizás nivel nuevo. */
export function win(game: Game, prize: Prize, hero: Hero, at: string): Game {
  const { fight } = game
  if (!fight) return game
  const before = levelOf(game.hero.exp)
  const level = levelOf(hero.exp)
  const loot = [`${prize.gold} monedas de oro`]
  let found = ''
  if (prize.slot) {
    found = GEAR[prize.slot][prize.tier] ?? ''
    const item = found.toLowerCase()
    loot.push(prize.tier > game.hero.gear[prize.slot] ? `${item} (¡equipado!)` : `${item} (vendido)`)
  }
  let next = event({ ...game, hero, fight: null, casting: 0 }, { type: 'muere', monster: fight.monster, amount: fight.hp, left: 0, kind: 'espada', isBoss: fight.isBoss })
  next = event(next, { type: 'cofre', amount: prize.tier, text: found || `${prize.gold} de oro` })
  next = say(next, at, 'loot', `Botín ${`de ${the(fight)}`.replace(/^de el /, 'del ')}: ${loot.join(', ')}.`)
  next = say(next, at, 'info', `Ganaste ${prize.exp} puntos de experiencia.`)
  if (level > before) {
    next = event({ ...next, hp: maxHp(level) }, { type: 'nivel', amount: level })
    next = say(next, at, 'nivel', `¡Subiste del nivel ${before} al nivel ${level}!`)
  }
  for (const feat of FEATS) {
    if (!hero.feats.includes(feat.id) || game.hero.feats.includes(feat.id)) continue
    next = say(event(next, { type: 'logro', text: feat.name }), at, 'nivel', `Logro desbloqueado: ${feat.name}.`)
  }

  return next
}

export function flee(game: Game, at: string): Game {
  const { fight } = game
  if (!fight) return game

  return say(event({ ...game, fight: null, casting: 0 }, { type: 'huye' }), at, 'info', `${the(fight, true)} se escapó: la tarea se cortó.`)
}

/** Compra la mascota, o la pone a caminar al lado si ya es tuya. */
export function adopt(hero: Hero, pet: PetId): Hero | null {
  if (hero.pets.includes(pet)) return { ...hero, pet: hero.pet === pet ? null : pet }
  if (hero.gold < PETS[pet].price) return null

  return { ...hero, gold: hero.gold - PETS[pet].price, pets: [...hero.pets, pet], pet }
}
