import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Game, Hero, Kind, PetId } from '../types'
import {
  adopt, block, BOSS_EVERY, expFor, FEAT_COUNT, FIRST_HERO, flee, GEAR, hurt, kindOf, levelOf, maxHp, MONSTERS, PETS, poke, prizeOf, RARITY, reward, SLOTS, spawn, strike, titleOf, win,
} from './rules'

const PANE = 'caceria'
const TONES = { info: '#e6e6e6', golpe: '#c9c9c9', dano: '#ff6b5e', loot: '#5fd97a', nivel: '#ffd23b' } as const

const first: Game = {
  hero: FIRST_HERO, hp: maxHp(1), mana: null, combo: 0, fight: null, casting: 0, castKind: 'rayo', seq: 0, events: [], log: [], isMuted: false,
}
const partida = atom({ plugin: 'caceria', key: 'partida' } as const, first, { shape: 'partida-2' })

const roll = () => Math.random()

async function clockText($: EngineInterface) {
  const now = new Date(await $.clock.now())

  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

/** Completa lo que un héroe guardado por una versión anterior no tenía. */
function toHero(value: unknown): Hero {
  const hero = value as Partial<Hero> | null | undefined
  const isKnown = typeof hero?.exp === 'number' && typeof hero.gold === 'number' && typeof hero.kills === 'number'
    && SLOTS.every(slot => typeof hero.gear?.[slot] === 'number')

  return isKnown ? { ...FIRST_HERO, ...hero } : FIRST_HERO
}

/** Cambia el héroe guardado sin pisar lo que haya ganado otra sesión. */
async function changeHero($: EngineInterface, change: (hero: Hero) => Hero | null): Promise<Hero | null> {
  for (let i = 0; i < 6; i++) {
    const held = await $.store.get('heroe', { isVersioned: true })
    const hero = change(toHero(held.value))
    if (!hero) return null
    if ((await $.store.set('heroe', hero, { ifVersion: held.version })).isSet) return hero
  }

  return null
}

async function loadHero($: EngineInterface): Promise<Hero> {
  return toHero(await $.store.get('heroe'))
}

async function refreshMana($: EngineInterface) {
  const { percent } = (await $.session.usage()).context
  await update($, partida, g => ({ ...g, mana: percent === undefined ? null : Math.max(0, 100 - percent) }))
}

async function play($: EngineInterface, asset: 'sounds/victoria.wav' | 'sounds/nivel.wav' | 'sounds/critico.wav') {
  if ((await read($, partida)).isMuted) return
  if (asset === 'sounds/victoria.wav') await $.audio.play({ asset: 'sounds/victoria.wav' }, { gain: 0.35 })
  else if (asset === 'sounds/nivel.wav') await $.audio.play({ asset: 'sounds/nivel.wav' }, { gain: 0.4 })
  else await $.audio.play({ asset: 'sounds/critico.wav' }, { gain: 0.35 })
}

async function startFight($: EngineInterface) {
  const at = await clockText($)
  const hero = await loadHero($)
  await update($, partida, g => spawn({ ...g, hero, hp: Math.max(g.hp, Math.round(maxHp(levelOf(hero.exp)) * 0.6)) }, at, roll))
}

async function startCast($: EngineInterface, kind: Kind) {
  await update($, partida, g => (g.fight ? { ...g, casting: g.casting + 1, castKind: kind } : g))
}

async function endCast($: EngineInterface, kind: Kind, outcome: 'bien' | 'fallo' | 'negado') {
  const at = await clockText($)
  await update($, partida, g => {
    const free = { ...g, casting: Math.max(0, g.casting - 1) }
    if (outcome === 'bien') return strike(free, kind, at, roll)

    return outcome === 'fallo' ? hurt(free, at, roll) : block(free, at)
  })
  await refreshMana($)
}

async function critical($: EngineInterface) {
  const at = await clockText($)
  if (!(await read($, partida)).fight) return false
  await update($, partida, g => strike(g, 'espada', at, roll, true))
  void play($, 'sounds/critico.wav').catch(() => {})

  return true
}

async function endFight($: EngineInterface, isWin: boolean) {
  const at = await clockText($)
  const game = await read($, partida)
  if (!game.fight) return
  if (!isWin) {
    await update($, partida, g => flee(g, at))
    return
  }
  const prize = prizeOf(game.fight, game.hero, game.combo, roll)
  const hero = (await changeHero($, held => reward(held, prize))) ?? reward(game.hero, prize)
  const isLevelUp = levelOf(hero.exp) > levelOf(game.hero.exp)
  await update($, partida, g => win(g, prize, hero, at))
  await refreshMana($)
  if (isLevelUp) await play($, 'sounds/nivel.wav')
  else await play($, 'sounds/victoria.wav')
}

async function pickPet($: EngineInterface, pet: PetId) {
  const hero = await changeHero($, held => adopt(held, pet))
  if (!hero) {
    $.ui.toast(`Te falta oro para ${PETS[pet].name}: cuesta ${PETS[pet].price}.`)
    return
  }
  await update($, partida, g => ({ ...g, hero }))
}

async function toggleSound($: EngineInterface) {
  const isMuted = !(await read($, partida)).isMuted
  await $.store.set('silencio', isMuted)
  await update($, partida, g => ({ ...g, isMuted }))

  return isMuted
}

const quiet = () => {}
let wasHit = false

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'caceria',
      description: 'Abre la cacería. También: critico, sonido',
      argumentHint: '[critico | sonido]',
    })
    const hero = await loadHero($)
    const isMuted = (await $.store.get('silencio')) === true
    await update($, partida, g => ({ ...g, hero, isMuted, fight: null, casting: 0, hp: maxHp(levelOf(hero.exp)) }))
    // Si la persona la cerró a mano, no se vuelve a abrir sola.
    if ((await $.store.get('cerrada')) !== true) void $.ui.open({ id: PANE, title: 'Cacería', columns: 46 }).catch(quiet)

    return next(e)
  })

  on('ui.close', async ($, e, next) => {
    if (e.id === PANE && e.origin.kind === 'person') await $.store.set('cerrada', true)

    return next(e)
  })

  on('command.run', { command: 'caceria' }, async ($, e) => {
    const word = e.args.trim().toLowerCase()
    if (word === 'sonido') return { text: (await toggleSound($)) ? 'Sonido apagado.' : 'Sonido prendido.' }
    if (word.startsWith('cr')) return { text: (await critical($)) ? '¡Golpe crítico!' : 'No hay ninguna criatura ahora.' }
    await $.store.set('cerrada', false)
    await $.ui.open({ id: PANE, title: 'Cacería', columns: 46 })

    return { text: '¡A cazar!' }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await startFight($).catch(quiet)

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) void endFight($, e.reason === 'answer').catch(quiet)

    return next(e)
  })

  // Solo mira: la herramienta corre igual, y su resultado no se toca.
  on('tool.call', async ($, e, next) => {
    const kind = kindOf(e.tool)
    void startCast($, kind).catch(quiet)
    try {
      const ran = await next(e)
      const outcome = ran.deny !== undefined ? 'negado' : ran.isError ? 'fallo' : 'bien'
      void endCast($, kind, outcome).catch(quiet)

      return ran
    } catch (error) {
      void endCast($, kind, 'fallo').catch(quiet)
      throw error
    }
  })

  // Si está instalado el mod del látigo, cada latigazo también es un crítico.
  on('state.set', async ($, e, next) => {
    const done = await next(e)
    const write = e as unknown as { plugin: string; key: string; value?: { value?: { isHit?: boolean }; isHit?: boolean } }
    if (write.plugin === 'latigo' && write.key === 'bicho') {
      const isHit = (write.value?.value ?? write.value)?.isHit === true
      if (isHit && !wasHit) void critical($).catch(quiet)
      wasHit = isHit
    }

    return done
  })

  on('ui.message', async ($, e, next) => {
    const data = e.data as { tipo?: unknown } | null
    if (e.element !== 'pelea' || data?.tipo !== 'toque') return next(e)
    await update($, partida, g => poke(g, roll))

    return {}
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const g = await read($, partida)
    const level = levelOf(g.hero.exp)
    const top = maxHp(level)
    const from = expFor(level)
    const to = expFor(level + 1)
    const { Box, Text, Button } = $.ui.resolve(e)
    const untilBoss = BOSS_EVERY - 1 - (g.hero.kills % BOSS_EVERY)
    const foe = g.fight ? MONSTERS[g.fight.monster] : null

    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column">
          <Text bold>{`Claude, nivel ${level}`}</Text>
          <Text dimColor>{foe ? `Peleando: ${foe.name}` : 'Descansando'}</Text>
        </Box>
      )
    }

    const meter = (name: string, part: number, color: string, value: string) => (
      <Box flexDirection="row" gap={1}>
        <Box width={11}><Text dimColor>{name}</Text></Box>
        <Box flexGrow={1} height={0.7} backgroundColor="promptBorder">
          <Box width={`${Math.round(Math.min(1, Math.max(0, part)) * 100)}%`} height={0.7} backgroundColor={color} />
        </Box>
        <Box width={11} justifyContent="flex-end"><Text>{value}</Text></Box>
      </Box>
    )

    let stage = <Text>{foe ? `Claude pelea contra: ${foe.name}` : 'Claude descansa junto al fuego.'}</Text>
    if (e.surface === 'desktop') {
      const { Client } = $.ui.resolve(e)
      const columns = Math.max(24, Math.min(90, Math.floor(e.props.bodyColumns)))
      const rows = Math.max(8, Math.round((columns * 8 * 0.65) / 17))
      const scene = foe ? foe.scene : (MONSTERS[g.events.findLast(one => one.monster)?.monster ?? 'orco'].scene)
      stage = (
        <Box width={columns} height={rows}>
          <Box position="absolute" left={0} top={0} width={columns} height={rows}>
            <Client key="mapa" module="./map.tsx" width={columns} height={rows} props={{ scene, columns, rows }} />
          </Box>
          <Box position="absolute" left={0} top={0} width={columns} height={rows}>
            <Client
              key="pelea"
              module="./scene.tsx"
              width={columns}
              height={rows}
              props={{
                events: g.events,
                fight: g.fight && foe ? { monster: g.fight.monster, name: titleOf(g.fight), left: g.fight.hp / g.fight.max, isBoss: g.fight.isBoss } : null,
                gear: g.hero.gear, level, life: g.hp / top, isCasting: g.casting > 0, castKind: g.castKind,
                combo: g.combo, pet: g.hero.pet, scene, columns, rows,
              }}
            />
          </Box>
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap={1}>
        {stage}
        <Box flexDirection="column">
          {meter('Vida', g.hp / top, '#d0392e', `${g.hp}/${top}`)}
          {meter('Maná', (g.mana ?? 100) / 100, '#3b6fe0', g.mana === null ? '–' : `${g.mana}%`)}
          {meter('Experiencia', (g.hero.exp - from) / (to - from), '#e0a92e', `nivel ${level}`)}
        </Box>
        <Box flexDirection="row" flexWrap="wrap" gap={2}>
          <Text>{`Oro: ${g.hero.gold}`}</Text>
          <Text>{`Criaturas vencidas: ${g.hero.kills}`}</Text>
          <Text>{`Jefes: ${g.hero.bosses}`}</Text>
          <Text>{`Mejor combo: x${Math.max(g.hero.record, g.combo)}`}</Text>
          <Text>{`Logros: ${g.hero.feats.length}/${FEAT_COUNT}`}</Text>
        </Box>
        <Text dimColor>{untilBoss === 0 ? (g.fight ? '¡Estás peleando contra un jefe!' : 'La próxima criatura es un jefe.') : `${untilBoss === 1 ? 'Falta 1 criatura' : `Faltan ${untilBoss} criaturas`} para el jefe.`}</Text>
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          {(Object.keys(PETS) as PetId[]).map(pet => (
            <Button key={`mascota-${pet}`} onPress={() => pickPet($, pet)}>
              {`${g.hero.pet === pet ? '✓ ' : ''}${PETS[pet].name}${g.hero.pets.includes(pet) ? '' : ` (${PETS[pet].price} oro)`}`}
            </Button>
          ))}
        </Box>
        <Box flexDirection="column">
          {SLOTS.map(slot => (
            <Box flexDirection="row" gap={1}>
              <Box width={11}><Text dimColor>{{ arma: 'Arma', armadura: 'Armadura', casco: 'Casco', escudo: 'Escudo' }[slot]}</Text></Box>
              <Text color={g.hero.gear[slot] > 1 ? RARITY[g.hero.gear[slot]] : undefined}>{GEAR[slot][g.hero.gear[slot]]}</Text>
            </Box>
          ))}
        </Box>
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          <Button key="critico" onPress={() => critical($)}>¡Golpe crítico!</Button>
          <Button key="sonido" onPress={() => toggleSound($)}>{g.isMuted ? 'Prender sonido' : 'Apagar sonido'}</Button>
        </Box>
        <Box flexDirection="column" backgroundColor="#1a1714" paddingX={1}>
          {g.log.length === 0 && <Text color="#9a9a9a">El registro de la cacería aparece acá.</Text>}
          {g.log.slice(-7).map(line => (
            <Text color={TONES[line.tone]}>{`${line.at} ${line.text}`}</Text>
          ))}
        </Box>
        <Text dimColor>Hacé clic en la criatura para pegarle. El maná es el contexto libre de esta conversación.</Text>
      </Box>
    )
  })
}


