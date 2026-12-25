import type { ClientModule } from 'claude-code'

import { MAP_H, MAP_W, mapArt } from './art'

type Props = { scene: number; columns: number; rows: number }

const cut = (v: number) => Math.round(v * 1000) / 1000

/** El fondo. No tiene reloj: se dibuja una vez y queda quieto. */
const Ground: ClientModule<Props> = ({ scene, columns, rows }, surface) => {
  const { Box } = surface.elements

  return (
    <Box width={columns} height={rows}>
      {mapArt(scene).map(([x, y, wide, tall, color]) => (
        <Box
          position="absolute"
          left={cut((x / MAP_W) * columns)}
          top={cut((y / MAP_H) * rows)}
          right={cut(((MAP_W - x - wide) / MAP_W) * columns)}
          bottom={cut(((MAP_H - y - tall) / MAP_H) * rows)}
          backgroundColor={color}
        />
      ))}
    </Box>
  )
}

export default Ground
