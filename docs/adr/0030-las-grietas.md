# ADR 0030 · El daño se ve en la pieza

Estado: aceptada (2026-12-31; cambió cómo se dibuja el 2027-01-01)

## Contexto

El daño de una pieza (ADR 0007) solo se leía en el marcador. Nadie lee letra chica a media pelea, y un trompo golpeado se veía igual que uno nuevo.

Primero se dibujó con grietas: cintas de tinta con orilla de papel, pegadas a la madera. No convenció: se leían como una calcomanía encima de la pieza y no como daño de la pieza.

## Decisión

- **El daño cambia la forma y el material.** La malla se talla: falta un pedazo, hay una hendidura o está doblada. Donde se fue la pintura se ve lo de adentro. Nada se pega encima.
- **El cuerpo y la cabeza son madera pintada.** Marcada, saltó la pintura y falta una astilla. Rajada, se abre con la veta, con el fondo oscuro, y le falta un pedazo en la orilla. Rota, le falta un trozo grande.
- **Cada material se daña a su modo** (ADR 0040), con los mismos golpes y su propia tabla. La madera cruda se astilla con la veta y adentro va más clara. La lámina no se raja: se abolla, se le dobla la orilla y se despinta hasta el metal; rota tiene un agujero de borde levantado. El plástico se estrella en líneas rectas de orilla blanca, y roto pierde un pedazo por donde se asoma el invento.
- **La punta es de fierro: no se astilla.** Marcada se gasta y se mella; rajada se dobla, y la chata, que es puro domo, se sume y se zafa de un lado; rota se troza y queda el muñón.
- **Se reconoce por la silueta**, también en chico y sin color.
- **Sale en el golpe que la causa.** La rota se sigue viendo rota hasta que empieza otra ronda, aunque en la cuenta ya haya repuesto.
- **Dónde y cuánto lo dicen la semilla del trompo y la pieza.** La misma se daña siempre igual.
- **El nombre no se toca.** Cerca de él lo tallado se va a cero, con la orilla quebrada.
- **A giro rápido se ve la vuelta, no el hueco.** Un hueco que da vueltas parpadea; por eso cada renglón se promedia alrededor: el hombro se ve hundido y pelado, con una raya oscura si hay raja. La punta mala gira con el dibujo, a doce cuadros, y el trompo cojea sobre ella. Es solo dibujo: la física no cambia.
- **Un golpe no arma nada.** Los tres estados dañados de cada pieza van en una sola malla, y el golpe escoge qué tramo se dibuja. El material ya sabe enseñar lo de adentro aunque la pieza esté sana, así que no se compila nada. La sana conserva su malla de siempre.
- **Se talla a ratos,** un par de milisegundos por cuadro, desde que el vecino o la junta se presentan (`presenta`, en `src/reta.js`) o se paran en el ruedo de la rápida: primero lo que el trompo ya trae, luego lo que le puede pasar con el siguiente golpe y al final lo demás. Lo que no está listo se ve como estaba. Su lugar en la tarjeta de video se aparta de una vez, antes de tallar: a media pelea no se crea nada. Al darle «¡Va!» el trompo que no cambió se queda, con lo que ya lleva tallado (`viste`, en `src/trompos.js`). En el menú espera a que acabe de armarse el cajón.
- **Lo que talla baja aparte** (`gubia-*.js`), cuando ya se ve el menú. Si no bajó, el trompo se ve sano y se vuelve a pedir después. Lo de cada familia va con su arte.
- **El dibujo recibe el estado como argumento** (ADR 0005): `modelo.raja({ punta, cuerpo, cabeza })`, de 0 a 3 cada una. Se ve así en Inicio, en la partida, en «Mis trompos» y en las fotos de la página (ADR 0041). Cada trompo de la caja trae su `dano`, y `dana(id, estados)` se lo cambia.
- **Donde no le va a pasar nada más** (la caja y las fotos) solo se talla cómo está: `raja(estados, true)`. Una foto de algo dañado espera a que baje con qué tallar; si no, saldría sana y así se quedaría.

## Lo que se probó y no

Para la punta se hicieron dos: doblada, y partida a lo largo, como una vaina. La partida solo se entendía de frente; de lado, su silueta era la de una sana, y a tamaño de teléfono la rota no se distinguía. Se quedó la doblada.

## Consecuencias

- No cambia la física, el daño ni el balance.
- Tallar tres trompos cuesta más que armar las grietas, pero repartido: ninguna pausa es larga. Falta medirlo en un teléfono.
- De cerca, en la caja de Tesoros, el trompo lleva la orilla de papel del menú: contra lo oscuro, la punta se perdía.
- El contorno, la sombra y la orilla de papel del menú usan la misma malla: lo que se añada alrededor de un trompo tiene que seguirla.
- La cámara de la mesa casi no ve la punta: en la pelea, lo que la delata es que cojea.

## Dónde está

En `src/dibujo/`, lo que baja con el juego: `adentro.js` (el material) y `dano.js` (pedir lo demás). Aparte, en `gubia.js`: `heridas.js` (qué le pasa al cuerpo y a la cabeza), `mellas.js` (a la punta), `filo.js` (morder, sumir, doblar y perforar), `talla.js` (la malla) y `obra.js` (a ratos). Las tablas de las familias, en `familias/danos.js`.

## Verificación

`test/dano.test.js`: la misma semilla da el mismo daño; en las nueve piezas los cuatro estados tienen siluetas distintas; ninguno toca un nombre, quieto ni barrido; a giro rápido la pieza queda redonda; los sanos tienen la malla de siempre, también los de familia; se talla por pasos y en orden; un golpe no sube nada a la tarjeta de video; y la pelea avisa en el golpe y limpia al empezar otra partida. `test/reta.test.js`: al presentarse ya están los que van a jugar. `test/e2e/dano.js`: lo dañado de una versión anterior en Inicio, la caja y las fotos, y los de familia en una partida que se recarga a la mitad. Que parezca daño y no dibujo es a ojo.
