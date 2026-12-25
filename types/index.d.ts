export type Kind = 'flecha' | 'espada' | 'fuego' | 'hielo' | 'aliado' | 'rayo'
export type MonsterId = 'rata' | 'arana' | 'esqueleto' | 'orco' | 'ciclope' | 'liche' | 'dragon' | 'demonio'
export type Slot = 'arma' | 'armadura' | 'casco' | 'escudo'
export type Gear = Record<Slot, number>
/** Lo que queda guardado entre sesiones. */
export type PetId = 'lobo' | 'fantasma' | 'dragoncito' | 'fenix'
export type Hero = {
  exp: number
  gold: number
  kills: number
  gear: Gear
  bosses: number
  /** El combo más largo. */
  record: number
  pets: PetId[]
  pet: PetId | null
  feats: string[]
}
export type Fight = { id: number; monster: MonsterId; hp: number; max: number; hits: number; isBoss: boolean }
export type GameEvent = {
  id: number
  type: 'aparece' | 'golpe' | 'bloqueo' | 'herida' | 'pocion' | 'muere' | 'huye' | 'nivel' | 'ulti' | 'mascota' | 'cofre' | 'logro' | 'toque' | 'furia'
  kind?: Kind
  monster?: MonsterId
  amount?: number
  isCrit?: boolean
  isBoss?: boolean
  /** Combo en curso después del golpe. */
  combo?: number
  text?: string
  /** Vida del monstruo después del evento, de 0 a 1. */
  left?: number
}
export type LogLine = { at: string; text: string; tone: 'info' | 'golpe' | 'dano' | 'loot' | 'nivel' }
export type Game = {
  hero: Hero
  hp: number
  mana: number | null
  combo: number
  fight: Fight | null
  casting: number
  castKind: Kind
  seq: number
  events: GameEvent[]
  log: LogLine[]
  isMuted: boolean
}

declare module 'claude-code' {
  interface PluginState {
    caceria: { partida: Shaped<Game> }
  }
}
