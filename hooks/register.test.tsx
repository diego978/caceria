import { expect, mock, test } from 'claude-code/testing'

import type { Game } from '../types'
import { createWorld, drawWorld, stepWorld } from './world'
import { adopt, expFor, FIRST_HERO, hurt, levelOf, maxHp, MONSTERS, prizeOf, reward, spawn, strike, win } from './rules'

const PANE = {
  plugin: 'caceria',
  component: 'Pane',
  requestId: 'caceria',
  props: { title: 'Cacería', isFocused: false, bodyColumns: 46, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

const settle = async () => {
  for (let i = 0; i < 200; i++) await Promise.resolve()
}

test('niveles: la cuenta va y vuelve', () => {
  for (let level = 1; level < 200; level++) {
    expect(levelOf(expFor(level))).toBe(level)
    expect(levelOf(expFor(level + 1) - 1)).toBe(level)
  }
})

test('ni la criatura ni el héroe mueren antes de tiempo', () => {
  let game: Game = {
    hero: FIRST_HERO, hp: maxHp(1), mana: null, combo: 0, fight: null, casting: 0, castKind: 'rayo', seq: 0, events: [], log: [], isMuted: false,
  }
  let seed = 7
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  game = spawn(game, '10:00', roll)
  for (let i = 0; i < 500; i++) {
    game = i % 3 ? strike(game, 'espada', '10:00', roll) : hurt(game, '10:00', roll)
    expect((game.fight?.hp ?? 0) > 0).toBe(true)
    expect(game.hp > 0 && game.hp <= maxHp(1)).toBe(true)
  }
  expect(game.events.length <= 22 && game.log.length <= 40).toBe(true)
})

test('un pedido entero: aparece, pelea, falla, muere y guarda el premio', async ($, on) => {
  const store = mock.store(on)
  mock.clock(on)
  on('audio.play', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'caceria' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 30 }, rateLimits: [] } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  let isBroken = false
  on('tool.call', () => (isBroken ? { result: 'no', text: 'no', isError: true } : { result: {} }) as never)
  void store

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /registro de la cacería/ })).toBeDefined()

  await $.turn.start({ text: 'hola', turnId: 't1' })
  await settle()
  expect(await ui.find({ type: 'Text', text: /Apareció/ })).toBeDefined()

  const ran = await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(ran.isError).toBeUndefined()
  await settle()
  expect(await ui.find({ type: 'Text', text: /bola de fuego/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^70%$/ })).toBeDefined()

  isBroken = true
  await $.tool.call({ tool: 'Bash', command: 'mal' })
  await settle()
  expect(await ui.find({ type: 'Text', text: /Algo falló/ })).toBeDefined()

  await ui.pointer({ type: 'down', x: 34, y: 6, button: 'left', in: 'pelea' } as never)
  await settle()
  await ui.press({ key: 'critico' })
  expect(await ui.find({ type: 'Text', text: /CRÍTICO/ })).toBeDefined()
  await ui.advance(4000)

  await $.turn.complete({ answer: 'listo', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await settle()
  expect(await ui.find({ type: 'Text', text: /Botín/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Criaturas vencidas: 1/ })).toBeDefined()
  await ui.advance(6000)
  await ui.unmount()
})

test('las ocho criaturas se dibujan sin pasarse de los límites', async ($, on) => {
  let held: unknown
  on('state.get', () => ({ value: { value: { shape: 'partida-2', value: held }, version: 1 } }) as never)
  for (const [monster, { name }] of Object.entries(MONSTERS)) {
    const game = {
      hero: { exp: 99999, gold: 1, kills: 1, gear: { arma: 4, armadura: 4, casco: 3, escudo: 4 }, bosses: 1, record: 30, pets: ['fenix'], pet: 'fenix', feats: [] }, hp: 100, mana: 50, combo: 12,
      fight: { id: 1, monster, hp: 50, max: 100, hits: 1, isBoss: false }, casting: 1, castKind: 'fuego', seq: 1, events: [], log: [], isMuted: true,
    }
    held = game
    const ui = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: 90 }, surface: 'desktop' })
    await ui.advance(1000)
    expect((await ui.findAll({ type: 'Text', text: new RegExp(name), in: 'pelea' })).length > 0).toBe(true)
    expect(name.length > 0 && (await ui.findAll({ type: 'Box', in: 'pelea' })).length > 150 && (await ui.findAll({ type: 'Box', in: 'mapa' })).length > 200).toBe(true)
    await ui.unmount()
  }
})

test('jefe cada cinco, combo con meteoritos y logros', () => {
  const roll = () => 0.5
  let game: Game = {
    hero: { ...FIRST_HERO, kills: 4 }, hp: 150, mana: null, combo: 0, fight: null, casting: 0, castKind: 'rayo', seq: 0, events: [], log: [], isMuted: false,
  }
  game = spawn(game, '10:00', roll)
  expect(game.fight?.isBoss).toBe(true)
  for (let i = 0; i < 10; i++) game = strike(game, 'fuego', '10:00', roll)
  let rages = 0
  for (let i = 0; i < 60; i++) {
    game = strike(game, 'espada', '10:00', roll)
    if (game.events[game.events.length - 1]?.type === 'furia') rages += 1
  }
  expect(rages > 0).toBe(true)
  for (let i = 0; i < 10 && game.combo % 10 !== 0; i++) game = strike(game, 'fuego', '10:00', roll)
  expect(game.events.some(e => e.type === 'ulti')).toBe(true)
  const fight = game.fight
  if (!fight) throw new Error('sin pelea')
  const prize = prizeOf(fight, game.hero, game.combo, roll)
  const hero = reward(game.hero, prize)
  expect(hero.bosses).toBe(1)
  expect(hero.feats.includes('jefe') && hero.feats.includes('combo')).toBe(true)
  game = win(game, prize, hero, '10:01')
  expect(game.events.some(e => e.type === 'cofre') && game.events.some(e => e.type === 'logro')).toBe(true)
  expect(hurt(spawn(game, '10:02', roll), '10:02', roll).combo).toBe(0)
})

test('la tienda cobra una vez y no fía', () => {
  const poor = { ...FIRST_HERO, gold: 100 }
  expect(adopt(poor, 'lobo')).toBeNull()
  const owner = adopt({ ...poor, gold: 130 }, 'lobo')
  expect(owner?.gold).toBe(10)
  expect(owner?.pet).toBe('lobo')
  expect(owner && adopt(owner, 'lobo')?.gold).toBe(10)
})

test('la pelea más cargada entra en el límite de dibujo', () => {
  const gear = { arma: 4, armadura: 4, casco: 3, escudo: 4 }
  for (const monster of ['dragon', 'demonio'] as const) {
    const events = [
      { id: 1, type: 'aparece', monster, isBoss: true, left: 1 }, { id: 2, type: 'golpe', kind: 'fuego', amount: 9999, isCrit: true, left: 0.9 },
      { id: 3, type: 'ulti', amount: 9999, left: 0.5 }, { id: 4, type: 'golpe', kind: 'hielo', amount: 9999, isCrit: true, left: 0.4 },
    ] as const
    const view = {
      events, fight: { monster, name: 'Azgorr, Fin de Todo', left: 1, isBoss: true }, gear, level: 99, life: 1, isCasting: true,
      castKind: 'fuego', combo: 120, pet: 'fenix', scene: 3,
    } as const
    const world = createWorld({ ...view, events: [] })
    let most = 0
    for (let i = 0; i < 200; i++) {
      stepWorld(world, view, 0.04)
      const { px } = drawWorld(world, view)
      const tree = px.map(([x, y, w, h, backgroundColor]) => ({
        type: 'Box', props: { position: 'absolute', left: +x.toFixed(2), top: +y.toFixed(2), right: +w.toFixed(2), bottom: +h.toFixed(2), backgroundColor }, children: [],
      }))
      most = Math.max(most, JSON.stringify(tree).length)
    }
    expect(most < 94000).toBe(true)
  }
})
