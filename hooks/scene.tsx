import type { ClientModule } from 'claude-code'

import { MAP_H, MAP_W } from './art'
import { createWorld, drawWorld, isBusy, stepWorld } from './world'
import type { View, World } from './world'

type Props = View & { columns: number; rows: number }
type Live = { world: World; view: Props; tick: number; poked: number }

const TICK = 40
const cut = (v: number) => Math.round(v * 100) / 100

const Battle: ClientModule<Props, { live: Live }> = (props, surface) => {
  const { Box, Text } = surface.elements
  const { columns, rows } = props
  // `live` es siempre el mismo objeto; el envoltorio nuevo pide el redibujo.
  const live: Live = surface.state?.live ?? { world: createWorld(props), view: props, tick: 0, poked: -9 }
  live.view = props
  if (!surface.state) {
    surface.setState({ live })
    // Un clic sobre la criatura también pega.
    surface.onPointer(event => {
      if (event.type !== 'down' || !live.world.monster || live.tick - live.poked < 3) return
      const x = (event.x / live.view.columns) * MAP_W
      if (x < 84) return
      live.poked = live.tick
      surface.post({ tipo: 'toque' })
    })
    surface.every(TICK, () => {
      live.tick += 1
      const { world, view } = live
      const hasNews = view.events.some(e => e.id > world.seen)
      const isActive = hasNews || isBusy(world)
      // Sin acción alcanza con menos cuadros, y ninguno si nadie mira.
      if (!isActive && (live.tick % 4 !== 0 || !surface.isWindowFocused || surface.isMotionReduced)) return
      stepWorld(world, view, (isActive ? TICK : TICK * 4) / 1000)
      surface.setState({ live })
    })
  }
  const { px, labels } = drawWorld(live.world, props)

  return (
    <Box width={columns} height={rows}>
      {px.map(([x, y, wide, tall, color]) => (
        <Box
          position="absolute"
          left={cut((x / MAP_W) * columns)}
          top={cut((y / MAP_H) * rows)}
          right={cut(((MAP_W - x - wide) / MAP_W) * columns)}
          bottom={cut(((MAP_H - y - tall) / MAP_H) * rows)}
          backgroundColor={color}
        />
      ))}
      {labels.map(label => (
        <Box
          position="absolute"
          left={cut(((label.x - 60) / MAP_W) * columns)}
          top={cut((label.y / MAP_H) * rows)}
          width={cut((120 / MAP_W) * columns)}
          justifyContent="center"
        >
          <Text color={label.color} bold={label.isBold === true} wrap="truncate">{label.text}</Text>
        </Box>
      ))}
    </Box>
  )
}

export default Battle
