# ADR 0042 · El taller, la mesa de pintura y el sello

Estado: aceptada (2027-01-01). Reemplaza el taller del ADR 0025 y lo que el ADR 0032 decía de cómo se ve una ganada. Completa los ADR 0021, 0039 y 0041. Desde el ADR 0047 el taller solo arma a El Renegado y no hay estampas doradas.

## Contexto

El taller era un cajón de la caja de cerillos, con piezas de 40 px. El dueño lo sintió chico: «el espacio para diseñar el trompo no tiene sentido que sea tan pequeño». Además «nada explica al usuario diferencias entre sus piezas», la pinta salía al azar y una pieza ganada no decía de quién era.

## Decisión

### El taller

- **Tu trompo es la pantalla.** Va en 3D de verdad, solo, contra un sol de papel. Se voltea con el dedo y, al escoger cabeza, cuerpo o punta, se voltea solo a enseñarla.
- **Tocar una pieza es probársela, no ponérsela.** El trompo cambia, una frase dice qué cambia y hasta tres cuerdas comparan la que trae con la nueva. «Ponérselo» la pone; «Como estaba» o salir la quitan.
- **Lo que falta también está, sin candado:** su foto a medias, la cara de quien la trae y «La da Don Clavo en La cuadra: gánale». Se puede probar y comparar.
- **Las fotos van a la misma escala y con tu pintura:** así se ve cuál es ancha y cuál alta, y no de qué color era.
- **La que trae otro de tus trompos se le puede pasar a éste;** aquél se queda con la de siempre.
- **«Échalo» no es una animación:** es ese armado, solo, con la física del juego y siempre el mismo tiro (`src/partida/prueba.js`). Lo que camina se achica para caber. Con movimiento reducido gira en su lugar.

### Lo que se dice de una pieza

- **Solo lo medido.** Las cifras y la frase de cada pieza son de `src/piezas/caracter.js`, y la compuerta las vigila (ADR 0037).
- **Cómo se leen juntas** está aparte, en `src/piezas/comparar.js`: qué se dice de más y de menos, y qué conviene. Entre dos cuerpos siempre sale un pro y un contra. No lleva ningún número.
- **Hasta tres cuerdas.** En la punta: se ladea, camina y cabecea. En el cuerpo: embiste, lo empujan y camina. La última de cada lugar no entra en la frase. Las cuerdas empiezan en cero, para no agrandar las diferencias.
- **Las cabezas no cambian el juego y así se dice.** No llevan cuerdas.

### La mesa de pintura

- **Cada cosa por su lado:** fondo, nombre, rayas, cabeza, letra, adorno, cono y madera. La maqueta proponía parejas de color ya hechas; sueltas dan más de dónde escoger.
- **Ningún color se niega.** Si con él no se leería el nombre, lo que estorba se acomoda solo, de preferencia con los colores que ya traía, y se dice qué se movió (`combina`, en `src/piezas/combina.js`).
- **Las de las juntas se ven tapadas** y, al tocarlas, dicen quién las da. Al ganar una, «Píntalo» lleva directo a ella.
- **Nada se guarda hasta «Así se queda».** Salirse no lo tira: mientras no se cierre el juego, ahí espera.
- **Un trompo de familia no se repinta** (ADR 0039). Se explica, se le puede cambiar el nombre y se ofrece pintar otro.
- **No traba:** primero sale la pintura chica y luego la completa, a ratos por cuadro (`src/dibujo/repinte.js`).

### El sello

- **Es una marca de fierro, no una calcomanía.** Cada vecino tiene el suyo, lo que su nombre dice: un clavo, una vaina, una paloma, un cuete, una chispa, una aguja y los lentes de La Seño (`src/dibujo/fierros.js`).
- **Se quema en el material, antes de la luz** (`src/dibujo/sellado.js`): chamusca la pintura, la hace saltar hasta lo de abajo y deja el trazo negro. Por eso agarra la trama, se barre con el nombre al girar y, si la pieza se raja, se va con su pedazo. No repinta nada: cambiar de pieza sigue sin costar.
- **Dónde:** en el hombro, para el cuerpo; en medio de la cara, para la cabeza; en la madera donde se clava, para la punta. Nunca sobre el nombre.
- **En las familias** sale lo que cada material tiene debajo, y el de la cabeza va a un lado para no tapar su dibujo.
- Solo lo lleva el tuyo. Los vecinos traen sus propias piezas.

### La caja

- **Las siete estampas van pegadas en la tapa,** normales o doradas. De las que faltan se ve su lugar, con el nombre.
- **No se siente vacía con uno:** los dos trompos que da la campaña tienen su lugar apartado con un papelito, que al tocarlo dice cómo se ganan. En lo demás viven una cuerda, canicas, cerillos, corcholatas y gises, que se hacen a un lado.
- **De la caja se va al taller.** El que llevas es con el que juegas desde entonces. De uno golpeado se lee qué trae y cuándo se compone.

### Lo que baja aparte

`banco.js`, su estilo y `muestras.js`, en cuanto se ve el menú. Si no llegan, se dice, y al volver a entrar se piden otra vez.

## Qué se fue

El cajón: la funda, las hileras, las casillas y los botones invisibles que iban encima. También «Otra pinta», al azar.

### El nombre

Se guarda al confirmarlo. Antes esperaba a que el diálogo avisara que cerró, y eso pasa un instante después: si se recargaba ahí, el trompo salía con otro nombre.

## Consecuencias

- Todos los trompos usan el mismo programa de video, lleven sello o no. Si no, el primero sellado trabaría al salir.
- La pinta a medio decidir se pierde al recargar.
- En el taller, las piezas de un trompo de familia salen con su arte y con el daño de su material. La punta es la de todos; del cono, el pedacito que trae.

## Verificación

`test/taller.test.js`: qué hay en cada lugar y de dónde sale, las frases, que cualquier color se pueda escoger y se lea, que la chata pasee más que el clavo y que cada vecino tenga su fierro. Los recorridos: `coleccion.js`, el taller; `pintura.js`, la mesa; `cuadra.js`, ganar una pintura y estrenarla; `caja.js`, la caja; `tamanos.js`, nueve tamaños. Cómo se ve el sello es a ojo.
