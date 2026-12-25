# Cacería

Un mod para Claude Code: una cacería en pixel art al costado del chat que se juega sola mientras Claude trabaja. Cada pedido trae una criatura, y cada herramienta que Claude usa es un ataque.

![Cuatro momentos: la cripta, un jefe, la lluvia de meteoritos y un cofre](imagen.png)

Inspirado en los juegos de rol clásicos. Los dibujos, nombres y sonidos son propios. No está afiliado a Tibia, a CipSoft ni a Anthropic.

## Instalación

En la app de escritorio: **+** al lado del cuadro de texto, **Plugins**, **Add marketplace** con `diego978/caceria`, y después **Add plugin**.

En Claude Code en la terminal:

```
/plugin install caceria --marketplace diego978/caceria
```

Desde una consola:

```
claude plugin install caceria --marketplace diego978/caceria
```

## Cómo se juega

| Claude hace esto | En el juego |
|---|---|
| Lee o busca archivos | Flechazo |
| Edita o escribe | Espadazo |
| Corre un comando | Bola de fuego |
| Usa la web | Lanza de hielo |
| Llama a un subagente | Aliado invocado |
| Algo falla | La criatura pega y se corta el combo |
| Termina | Golpe final y cofre |

- Cada quinta criatura es un jefe.
- Cada diez ataques seguidos cae una lluvia de meteoritos.
- Hacé clic en la criatura para pegarle vos.
- Con el oro se compran mascotas que atacan solas.
- El progreso se guarda entre sesiones.

La barra de maná es el contexto libre de la conversación. La vida de la criatura no indica cuánto falta para terminar.

| Comando | Qué hace |
|---|---|
| `/caceria` | Abre el panel |
| `/caceria critico` | Golpe crítico |
| `/caceria sonido` | Prende o apaga los sonidos |

Está pensado para la app de escritorio.

## Privacidad

El mod solo mira qué herramienta se usó y si falló. No cambia lo que hace Claude, no llama a ningún modelo y no manda nada a internet. El progreso queda guardado en la compu.
