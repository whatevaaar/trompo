# ADR 0006 · Física 3D propia

Estado: aceptada (2026-12-30)

## Contexto

La física es la esencia del juego: que un trompo duerma, cabecee, se monte en otro o le robe giro tiene que salir de ella. También tiene que ser determinista y barata, porque el balance juega decenas de miles de rondas por PR. Al principio se pensó en un modelo simplificado; el dueño pidió 3D real.

## Decisión

Un motor propio en `src/fisica/`, sin dependencias:

- **Cuerpo rígido simétrico en 3D.** Se guarda el momento angular, y el movimiento libre es exacto: el eje gira alrededor de él. La precesión, la nutación y el trompo dormido no están programados; aparecen.
- **La forma** es una esfera por pieza más la cara de la cabeza (domo, plana o cuenco). Masa, centro de masa e inercias se calculan de las tres piezas.
- **Contactos por impulso:** normal, fricción de Coulomb y roce al pivotar. Un contacto nunca agrega energía.
- **Piso con hoyito** de 100 cm de radio de curvatura, que junta a los trompos, y un bordo alrededor (ADR 0015). Fuera del círculo el roce que gasta giro es el triple.
- **960 pasos por segundo**, en centímetros, gramos y segundos.
- **Ninguna pieza tiene «ataque» ni «defensa».** Solo geometría, masa y fricción.

Lo único que no es física pura son las acciones (ADR 0014, 0017 y 0018).

## Consecuencias

- Una ronda se simula en unas decenas de milisegundos.
- Lo que se dibuja y lo que choca no son idénticos: el cono de abajo es dibujo y la física toca con esferas. Si se nota, se agregan esferas.
- El motor es nuestro: sus errores también.

## Alternativas descartadas

- **Rapier**, como en Volteazo: habría que comprobar cómo trata el giro rápido y corregir por fuera los contactos de una punta. Allá los volteos acabaron resolviéndose con impulsos deterministas propios.
- **Modelo 2D con «inclinación» como barra:** barato, pero montarse o picar serían reglas y no consecuencias.

## Verificación

`test/fisica.test.js`: conservación del momento y la energía en vuelo, precesión contra Ω = m·g·l/(I·ω), dormido contra sin giro, el piso y los choques no dan energía, robo de giro entre contrarios y carga al montarse.
