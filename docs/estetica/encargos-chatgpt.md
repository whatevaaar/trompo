# Encargos para ChatGPT

Dos trabajos que no chocan con lo que se está construyendo. Cada uno va en su propia conversación: pega **Contexto** y luego un solo encargo. El 1 no necesita el repo; el 2, sí.

## Contexto

**Trompo** es un juego web vertical para teléfono, hecho en México. Dos trompos pelean en un ruedo de tierra; pierde la ronda el primero que se detiene o al que se le rompe una pieza. Se juega a dos de tres. Se puede probar en https://trompo-ten.vercel.app.

Lo que se puede hacer:

| Acción | Gesto | Qué cuesta |
|---|---|---|
| **Jalón** | Jalar la cuerda para lanzar | Muy fuerte sale «con madre»: pega más, pero se desestabiliza antes |
| **Embestida** | Latigazo con el dedo hacia el rival | Pierdes estabilidad, y más si fallas |
| **Plantarse** | Dejar el dedo puesto | Aguantas embestidas, pero no te mueves y te pueden picar |
| **Picada** | Arrastrar la marca y caer encima | Una por ronda; si el otro se quita, la perdiste |

Se contestan entre sí: plantarse le gana a la embestida, la picada le gana a plantarse, y quitarse le gana a la picada.

**Estilo:** «Patio dibujado». Contorno grueso azul tinta, sombras de puntos como impresión barata, colores planos de lotería y caja de cerillos. Colores: rojo `#c9202d`, azul `#2765c4`, oro `#f4b02c`, papel `#f8e9cb`, tinta `#14205a`, nopal `#23754c`, rosa `#c4216d` y turquesa `#0e7079`. El fondo va frío o papel: un exceso de rojos y naranjas ya se descartó por demasiado cálido.

**Voz:** mexicana de barrio, corta y con gracia. Que suene a alguien que conoces.

**Evita:** sarapes, sombreros, calaveras y bigotes de adorno; narcos, políticos, marcas y personas reales; chistes a costa del cuerpo, el acento o la pobreza de alguien; groserías fuertes. «Con madre» es el tope.

**No hagas:** cambios al PR #6, a la rama `docs/familias-patio`, al menú (`menu/caja-de-cerillos`) ni al barranco (`escenario/barranco`).

## Encargo 1. Siete rivales con nombre y maña

Hoy el rival cambia de nombre y de nivel, pero no de personalidad. Queremos siete que reconozcas por cómo juegan, aunque les taparas el nombre.

Las mañas ya están escogidas. Tú pones quién es cada quien:

| # | Maña | Cómo se le gana | Dificultad |
|---|---|---|---|
| 1 | Apenas aprende: jala flojito y no usa habilidades | Con lo que sea; es la bienvenida | Muy fácil |
| 2 | Embiste sin parar, aunque se esté cayendo | Plantarte y dejar que se canse | Fácil |
| 3 | Se planta y te espera | Picarlo | Media |
| 4 | Siempre jala con madre: aplasta al principio y se acaba pronto | Aguantar los primeros segundos | Media |
| 5 | Guarda la picada para cuando estás rajado o plantado | Moverte cuando avisa | Difícil |
| 6 | Vive en la Azotea y te empuja al barranco | Quedarte en el centro y no fallar | Difícil |
| 7 | Hace de todo y contesta casi todo | Engañarlo para que gaste su picada | Jefe |

### Reglas

- **La personalidad explica la maña.** Quien se planta es terco de por sí; quien embiste, no sabe esperar.
- Edades y géneros variados. Son vecinos, no villanos: quieres volver a verlos.
- **La maña se ve antes de sufrirla.** La frase de entrada da una pista, sin explicarla.
- Un solo lugar por rival: Patio, Carpintería, Cancha o Azotea. Que cada lugar tenga al menos uno.
- Los siete se distinguen de un vistazo por silueta, no solo por color.
- No inventes habilidades ni piezas, ni le des ventajas al rival: juega con lo mismo que tú.

### Qué entregar

**A. Una ficha por rival**, con estos campos exactos:

- `nombre`: hasta 12 letras; es lo que va rotulado en su trompo.
- `quien`: quién es, en una frase.
- `lugar` y por qué está ahí.
- `mania`: un gesto o costumbre que se pueda dibujar.
- `trompo`: una opción de cada lista.
  - punta: `clavo` (gira fino, frágil de equilibrio), `bola` (equilibrada) o `chata` (pesada y firme)
  - cuerpo: `panzon`, `alto` o `ancho`
  - cabeza: `domo`, `plana` o `corona`
  - letra: `rotulo`, `manuscrita`, `bloque` o `gorda`
  - adorno: `estrella`, `flor`, `ojo`, `rayo` o `sol`
  - cono: `gajos`, `picos`, `aros` o `espiral`
- `colores`: **dos** combinaciones con distinta `base`, porque el rival nunca lleva la misma base que tú. Escoge por número:

| # | Base | Letra | Filete | Tapa |
|---|---|---|---|---|
| 1 | rojo | papel | oro | oro |
| 2 | rojo | oro | papel | azul |
| 3 | azul | oro | papel | rojo |
| 4 | azul | papel | rojo | oro |
| 5 | azul | papel | oro | papel |
| 6 | oro | papel | rojo | azul |
| 7 | oro | rojo | papel | rojo |
| 8 | papel | rojo | azul | rojo |
| 9 | papel | oro | rojo | azul |

- `premio`: qué te llevas si le ganas la partida, sacado de su propio trompo.

**B. Frases**, de hasta 40 letras cada una y tres por momento: `entra`, `gana_ronda`, `pierde_ronda`, `gana_partida`, `pierde_partida` y `revancha`. Ninguna se repite entre rivales.

**C. Un retrato por rival**, en imagen: de la cintura para arriba, cuadrado, con fondo liso de papel y en el estilo de arriba. Sin letras dentro de la imagen. Primero haz **una** lámina con los siete juntos para comparar siluetas; cuando esté aprobada, los retratos sueltos.

**D. Un archivo** `rivales.md` con las fichas y las frases. Si tienes acceso al repo, va en `docs/estetica/rivales.md`, en la rama `docs/rivales` desde `main`, con un PR en borrador. Las imágenes no se suben al repo: se entregan aparte.

### Orden de trabajo

1. Propón **dos opciones por rival** en una línea: nombre, quién es y su mejor frase.
2. Espera a que el dueño escoja.
3. Haz la lámina de siluetas y espera otra vez.
4. Completa fichas, frases y retratos.

**Está listo si** alguien lee solo las frases de entrada, sin nombres, y le atina a la maña de por lo menos cinco.

## Encargo 2. Pruebas para las revisiones del repo

Este es de código y necesita acceso al repo `whatevaaar/trompo`. `npm run check:repo` cuida las reglas del proyecto, pero casi nada lo prueba a él: si se descompone, deja de avisar y nadie se entera.

- **Rama:** `test/revisiones`, desde `main`. Un PR en borrador; no lo integres.
- **Lee antes:** `HANDOFF.md`, los ADR 0001 a 0005 y 0024, y `test/colores.test.js`, para no repetir lo que ya prueba.
- **Qué probar:** `tools/check-repo.js`, `tools/check-capas.js`, `tools/check-ci.js`, `tools/check-colores.js` y `tools/lexer.js`.
- **Cómo:** `node --test`, sin dependencias nuevas, en archivos nuevos `test/check-<nombre>.test.js`. Usa las funciones que ya exportan, con reglas y archivos inventados en memoria. Nada de red ni de esperas.
- **Por cada regla, dos casos:** uno que debe pasar y otro que debe fallar, y que el mensaje diga qué archivo es y cómo arreglarlo.
- **No cambies** `src/`, `tools/`, el flujo de CI ni las reglas. Si encuentras un error en una revisión, no lo escondas: descríbelo en el PR con el caso que lo demuestra.
- **Límites:** 800 líneas por archivo de prueba. Nombres, comentarios y commits en español.
- **Antes de entregar:** `npm run check:repo`, `npm run lint`, `npm run format:check` y `npm run test:unit`. GitHub Actions puede estar detenido por facturación: valida en local y dilo en el PR.
- **Comprueba que sirven:** rompe a propósito una línea de cada revisión, confirma que alguna prueba falla y déjala como estaba. Pon en el PR qué rompiste y qué prueba lo notó.

**Está listo si** cada regla de `tools/repo-rules.json` tiene al menos una prueba que falla cuando alguien la desactiva.

## Cómo se entrega

Pásale a Claude el `rivales.md`, las imágenes aprobadas o el enlace del PR. Claude revisa contra este documento, un Opus lo lleva al juego y se integra.
