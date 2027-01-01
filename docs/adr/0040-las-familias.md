# ADR 0040 · Las familias son datos y un dibujo

Estado: aceptada (2027-01-01)

## Contexto

Todos los trompos salían de una semilla y se parecían: la misma tapa lisa, el mismo filete, otro color. Las guías de `docs/estetica/familias/` proponen tres familias con arte propio, de seis modelos cada una. Hacía falta dibujar la primera de cada una y dejar lugar para las demás, sin cambiarle la cara a los trompos que ya existen.

## Decisión

### Qué es una familia

- **Datos:** `src/piezas/familias.js` tiene familias y modelos por id. Los ids se guardan y no se cambian. Los primeros: `merced/bascula`, `ring/candado` y `atomicos/canica-7`.
- **Un dibujo:** `src/dibujo/familias/` tiene un archivo por familia, con su material y un `Dibujo` por modelo: sus tonos, sus alturas, el lado, la planta y qué aros deja al girar.
- **Agregar un modelo** es sumar sus datos y su `Dibujo`. Nada más se toca.
- **Es una pinta como cualquier otra.** `pintaDe(familia, modelo, nombre)` da una `Pinta` con `familia` y `modelo`, y se dibuja con las funciones de siempre. El arte es fijo: solo cambia el nombre. La física no se entera (ADR 0010).
- **Los de siempre no llevan familia** y se pintan igual, pixel por pixel.
- **El arte baja aparte.** La primera descarga ya casi llega a su tope (ADR 0001) y faltan quince modelos. Quien vaya a dibujar uno espera antes a `cargaFamilias()` (`src/dibujo/familias/familias.js`). La app instalada también lo guarda, para jugar sin internet.
- Un modelo que no ha bajado, o que esta versión no conoce, se ve como uno de siempre: no truena.

### Cómo se pinta

- **Un lienzo con dos dibujos:** el lado, con las medidas de siempre, y la planta, lo que se ve desde arriba. La cabeza y el hombro leen la planta. Así un dibujo cruza de una pieza a la otra, y la tapa deja de ser lisa.
- **El dibujo se acomoda a la pieza.** La cabeza siempre ocupa la mitad del radio de la planta y el hombro, lo demás. Por eso sirve en los 27 armados, y cambiar de pieza no repinta.
- **El nombre va donde siempre,** dos veces. Así ninguna grieta lo toca (ADR 0030) y el menú siempre encuentra uno de frente. Uno largo se estira un poco a lo alto.
- **El giro se dibuja:** el lado, como los de siempre; la planta, en aros con un rastro corto de su dibujo. La cabeza también se barre: si no, parpadea.
- **El material cambia con números, no con sombreadores:** barniz, lámina repujada o plástico son los mismos programas con otro brillo y otro relieve. Nada es transparente.
- **Una pieza ganada manda en su lugar** (ADR 0032): una cabeza ganada tapa la de la familia, y un cuerpo ganado trae su propia pintura.

### En qué nos apartamos de las guías

- **Lo del reverso va a los costados,** porque atrás hay otro nombre: los platillos, el kilo, las agujetas y el 7.
- **La Báscula:** el abanico se abre hacia el frente y llega a la orilla. Hacia atrás, desde la cámara de la mesa casi no se veía. El sello de kilo es la pesa de un platillo; en el otro hay jitomates.
- **El Candado:** el puente es un candado completo y los ojos van inclinados hacia el frente. El nombre va en rojo, en la boca de la máscara. Sobre azul, de frente se confundía con un trompo azul de los de siempre. Atrás hay llamas, para que la nuca tampoco quede azul.
- **Canica 7:** la carcasa es turquesa y no azul, para no parecerse al Candado. La canica lleva dos hojas de color, como las de ojo de gato. La órbita va más adentro, donde la cámara la alcanza.
- **Los colores son mezclas de Lotería** casi iguales a los de las guías (ADR 0024). Solo el turquesa `#36cabb` es nuevo: ninguna mezcla llega a ser tan viva.

### Cómo se vería el daño

No se hizo aquí. Hoy las tres usan las grietas de tinta del ADR 0030. Cada material pide lo suyo:

- **Madera:** astillas a lo largo de la veta, con madera clara adentro.
- **Lámina:** no se raja. Se abolla, se dobla en la orilla y se despinta hasta el metal; lo roto es un borde levantado.
- **Plástico:** se estrella en líneas rectas que salen del golpe, con orilla blanca, y al final le falta un pedazo por donde se asoma el invento.

## Consecuencias

- Al partir la descarga, Three.js queda en su propio archivo. La página lo pide a la par del juego.
- Pintar uno cuesta como un tercio más que uno de siempre, y ocupa unos 29 MB de video en vez de 25. En la caja, 5 en vez de 2.
- Una pieza suelta de familia, en el menú o en una foto, todavía se ve con las tintas de `colores` y no con su arte. Falta cuando se conecten.
- Nada de esto sale aún en el juego: falta guardar la familia y escogerla.

## Verificación

`test/familias.test.js`: la familia actual se pinta con las mismas órdenes que antes, cada modelo tiene su dibujo, el arte no cambia con el nombre, el nombre contrasta, y en los 27 armados el cuerpo es el mismo y cada punto cae en su dibujo. Lo demás es a ojo, con `npm run familias`, que dibuja las hojas para comparar; con `-- mide`, cuánto cuesta.
