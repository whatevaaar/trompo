# ADR 0016 · El jalón tiene tres zonas

Estado: aceptada (2026-12-30)

## Contexto

Más rápido era siempre mejor. El jalón, solo, le daba a un novato 87 % contra otro igual, y no había nada que escoger.

## Decisión

| Zona | Cómo sale | Para qué |
|---|---|---|
| Corto | Poco giro, derecho | Sale firme; es lo que da no jalar |
| Bueno | Giro completo, derecho | El que más dura |
| Con madre | 50 % más de giro, un poco ladeado; su punta raspa más y su embestida sale 35 % más rápida | Acabar pronto |

- **Dentro de «bueno» todo vale lo mismo.** Es una zona ancha y no un punto exacto: el jalón es muy rápido para corregirlo a medio camino.
- **«Con madre» es otra forma de jugar:** parejo contra un buen jalón, y si nadie lo toca se cansa antes y pega más en el bordo.
- **Se sabe al soltar:** texto, un háptico distinto por zona y cómo sale el trompo. No hay medidor.
- El gesto solo mide la rapidez (`GESTO`, en `src/entrada/gesto.js`); qué significa lo dice `JALON` (`src/partida/lanzar.js`).

Reemplaza del ADR 0012 lo que hace la rapidez y el 62 % de giro de quien no jala: ahora sale con 68 %.

## Consecuencias

El corto pierde contra el bueno: es la zona de quien no se anima, no una tercera estrategia. Dónde empieza «con madre» se decidió con un dedo simulado y falta probarlo con dedos reales.

## Verificación

`test/partida.test.js` y los controles `embestida/madre` y `piso/bailan`.
