# ADR 0008 · El gesto y las habilidades

Estado: aceptada (2026-12-30)

## Contexto

Después de lanzar, una ronda sigue girando varios segundos. Sin nada que hacer, el juego es mirar. Con un botón que siempre conviene, tampoco hay decisión.

## Decisión

**Lanzar:** el dedo sube y jala de regreso. Subir decide dónde cae y con qué fuerza; el jalón, el giro. Quien no jala no falla: sale con 62 % del giro.

**Después de lanzar:**

| Acción | Dedo | Qué da | Qué cuesta |
|---|---|---|---|
| Enderezar | Mantener | Estabilidad | Giro mientras se aprieta; con poco giro rinde menos |
| Respingo | Toque, una vez | Avienta al rival si hay contacto en 0.14 s | Estabilidad: poca si acierta, mucha si falla |
| A la mano | Subir, una vez | Recoger el trompo y soltarlo en otro lado | 10 % del giro; no lo recupera |

Se descartó una onda de repulsión sin contacto: anulaba picar y montarse, que son el techo, y siempre convenía en el mismo momento.

**Provisional:** son tres acciones. Si al jugar resultan demasiadas, sale la que menos aporte.

## Verificación

`test/gesto.test.js`, `test/partida.test.js` y los controles `duelos/habilidades` (usarlas bien debe ayudar, sin decidir) y `duelos/aporrear` (usarlas al azar debe ser peor que no usarlas).
