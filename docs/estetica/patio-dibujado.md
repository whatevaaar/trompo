# Patio dibujado

Una caja de cerillos que cobró vida a las cinco de la tarde. El porqué está en el ADR 0011; aquí, cómo se hace.

## Colores

Ocho tintas, la paleta «Lotería» (ADR 0024). Cada una tiene sombra, base y luz.

| Tinta | Para qué, en la interfaz y las señales | En el dibujo |
|---|---|---|
| Rojo | Lo que se aprieta; en sombra, peligro | Trompos, tapetes, tabique con oro |
| Azul | Lo tuyo | Trompos, puertas, azulejo |
| Oro | Lo escogido | Filetes, rayos, madera |
| Papel | Fondos y letras claras | Cal, tierra clara |
| Tinta | Texto | Todo contorno, toda sombra de letra |
| Nopal | Lugares | Plantas, la cancha |
| Rosa | El rival | Bugambilia |
| Turquesa | Tesoros | Agua |

No hay negro ni gris: lo oscuro es tinta azul. Viven en `src/piezas/tintas.js` y en ningún otro lado. Si falta un tono, se mezcla con `cuarto` o `medio`; antes, busca en `MADERA`, `ARENA` y `BARRO`.

Las combinaciones de un trompo se escogen a mano (`COLORES`, en `src/piezas/pinta.js`) para que el nombre resalte. El rojo no va sobre tinta: en chico no se lee.

## Tinta

- Todo objeto lleva contorno, y su grueso cambia como hecho a mano. Los trompos llevan el más grueso; las piedras, el más delgado.
- El contorno tiembla a ocho cuadros por segundo. Con «reducir movimiento» se queda quieto.
- La sombra es semitono: puntos a 45 grados.
- Lo que dice de quién es una pieza se quema, no se pega: trazo negro, pintura que saltó y la orilla que agarra la luz (ADR 0042).
- Los trazos empiezan y acaban en punta (`trazo`, en `src/dibujo/plumilla.js`). Nada de líneas parejas.
- El daño cambia la pieza, no se le dibuja encima: falta un pedazo, se ve la madera cruda, la lámina se abolla, el plástico se estrella o el fierro está chueco. Se reconoce por la silueta y nunca toca el nombre (ADR 0030).

## Piso

El centro va claro y limpio, porque ahí se pelea. El detalle fuerte, rojo y azul, va fuera del aro de cal. La punta raya la tierra y ese surco se queda toda la ronda.

## Lugares

Patio, Carpintería, Cancha y Azotea (ADR 0022). Cada uno se reconoce en tres cosas: el dibujo alrededor del bordo, lo que hay detrás y su estampa en la caja de cerillos.

- El centro sigue claro y limpio. La orilla del círculo siempre lleva su raya: de cal, de gis o de lápiz rojo.
- La utilería es sólida, con contorno y sombra de verdad, y va fuera del bordo. Pintado en el piso, solo lo que en la vida va pintado: rayas de cancha, azulejo, un gato con gis.
- Lo más reconocible va atrás y al centro, entre el bordo y la pared: es lo que se ve en un teléfono parado.
- Cada lugar tiene un color que manda: la tierra y la bugambilia en el Patio, la madera en la Carpintería, el nopal en la Cancha, y el barro rosado en la Azotea.
- El Patio es el de una casa: barda oro y almagre descarapelada, puerta azul, lavadero y silla de lámina. El ruedo va cercado con ladrillo enterrado en diagonal. Los cerillos y su cajita salen siempre: son la firma.
- Lo que tiene altura en el ruedo se pinta como bulto: falda clara, contorno más grueso del lado de la sombra y puntos detrás (ADR 0033).
- Un objeto es de un solo lugar. La ropa tendida y el nopal son de la Azotea.

## El menú

Tu trompo contra el cielo de etiqueta, o el ruedo donde se va a jugar, y encima papel, cartón y madera (ADR 0041). Una caja de cerillos siempre trae lo que sigue: se raspa para avanzar. En el taller y en la pintura, tu trompo solo, contra un sol de papel, y abajo el banco de madera (ADR 0042).

- El cielo es azul y papel, en todos los lugares. Rojo solo la lija, que es lo que se raspa; así «Jugar» manda.
- Los colores salen de las escalas de Lotería (`src/piezas/tintas.js`): sombra, base y luz de cada uno. Nada de hexadecimales sueltos.
- Lo que es del juego se enseña con el juego: la pieza, el trompo y el vecino son fotos suyas, recortadas, nunca un ícono.
- Una estampa ganada va pegada, chueca y con su orilla picada; la dorada, en papel de oro. La que falta es puro retrato, con la orilla punteada.
- Lo escogido va en oro y con paloma: nunca solo el color.
- El letrero y el nombre van siempre completos. Si el trompo crece, el letrero sube.
- Cada cosa que se toca se mueve al tocarla. Lo que se arrastra se asoma solo.
- Lo que se hace con un gesto no lleva botón ni parece uno: el objeto invita. Raspar deja raya, chispas de papel y oro con contorno, y humo dibujado; nada borroso.
- La franja que se raspa mide de alto lo que un pulgar necesita, y su letra nunca toca la orilla.

## Letras

- Los trompos usan cuatro: Lobster Two, Oleo Script Swash Caps, Alfa Slab One y Chango. Siempre con contorno y sombra maciza de tinta.
- La interfaz usa dos: Alfa Slab One para títulos y el botón principal, Barlow Condensed para lo demás.
- Un nombre tiene hasta 12 letras y ocupa menos de un tercio de la vuelta: así se ve completo de frente.

## Movimiento

- Girando rápido, el nombre pasa barrido y se sigue leyendo; al cansarse aparece la pintura completa.
- Un golpe fuerte detiene la acción unas centésimas y suelta una voz: ¡ZAS!, ¡TOMA!, ¡CUAS! Una a la vez.
- El resultado de la ronda lo dice una caja de cerillos que cae en el lugar, prendida o apagada. Es un objeto: nada de letreros encima.
- El polvo son cuatro dibujos, no humo.

## Qué no se vale

- Degradados, brillos difusos y sombras borrosas en la interfaz.
- Materiales sin tinta o figuras sin contorno.
- Tapar la pelea: ningún efecto cubre a los dos trompos más de medio segundo.
- Imitar una marca de cerillos real.
