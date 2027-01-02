# ADR 0021 · La caja de Tesoros es un objeto del patio

Estado: aceptada (2026-12-30). La primera versión era una ventana con fotos de los trompos; ésta la reemplaza el mismo día. El ADR 0041 cambia las muestras por tus trompos de verdad, con un botón para escoger con cuál juegas; el acomodo se guarda con ellos (ADR 0039). El ADR 0042 le pone las estampas en la tapa, lo que vive en los huecos y el paso al taller.

## Contexto

La colección todavía no existe (ADR 0007), pero hacía falta sentir cómo es tener varios trompos y acomodarlos. El dueño hizo una caja de madera con paño rojo y doce lugares. La primera versión la mostraba en una ventana, con los trompos en fotos y botones para acomodar y guardar. Se sentía como pantalla de inventario. La idea es otra: abres tu caja en el patio, metes la mano, sacas un trompo, lo miras y lo regresas.

## Decisión

- **La caja está en el patio.** Es parte de la escena, en la tierra, junto a la caja de cerillos del menú (ADR 0025), con la luz y las sombras de siempre. Al entrar, la cámara va hacia ella y la tapa se abre; al salir, al revés. Todo se puede interrumpir.
- **Los trompos son los modelos de verdad**, recostados en el hueco de su paño. Cada uno persigue su sitio con un resorte: el lugar, la mano o la cámara. Cambiar de idea a medio camino no necesita nada especial.
- **Lo que se hace con un gesto no lleva botón.** Es regla para todo el juego. Se toca para mirar, se arrastra para acomodar y se toca fuera para regresar. No se ve ningún botón. La pista sale las primeras tres veces.
- **La caja se cierra con la mano.** Se baja la tapa y sigue al dedo; pasada la mitad, o con vuelo, cae, pega y la cámara regresa a Inicio. Si no, se vuelve a abrir. Tocar el piso, sea cual sea el lugar, también la cierra, igual que tocar fuera regresa un trompo. Un hueco vacío, el marco y la tapa no la cierran.
- **Manda dónde empieza el dedo:** en un trompo, se lleva el trompo, aunque se asome sobre la tapa; en la tapa, la tapa. A menos de 20 px de la orilla no se agarra: ahí el gesto es del teléfono.
- **Un trompo que se ve se puede tocar.** También mientras la tapa se abre o él viene en camino: el toque se atiende ahí mismo, sin esperar. Lo que la tapa todavía cubre no cuenta, y tocar la tapa mientras se abre no la cierra.
- **Se descubre sola.** Mientras no la haya cerrado con la mano, a ratos la pista dice «Baja la tapa para cerrar» y la tapa cabecea. Deja de salir al aprenderlo (`trompo.tesoros.cierra`) o después de ocho veces.
- **Sin arrastrar también se puede todo.** Sobre cada lugar hay un botón que no se ve, para el teclado y el lector de pantalla. Va con su lugar en cada cuadro, no por un rato: con un cuadro largo al recargar, se quedaba donde estaba antes de llegar la cámara. «Cerrar la caja» y «Cambiar de lugar» aparecen solo cuando les llega el foco.
- **Guarda el acomodo y nada más:** doce números en `trompo.tesoros.1`. El 0 es tu trompo, del 1 al 7 las muestras y -1 un hueco. Si falta, sobra o se repite uno, se empieza con el acomodo inicial. Aparte, `trompo.tesoros.veces` cuenta las aperturas para la pista.
- **Tu trompo es el del taller:** se lee al abrir. La caja no lo copia ni lo cambia.
- **Las muestras son siete semillas fijas** (`MUESTRAS`, en `src/dibujo/tesoros.js`), iguales para todos. No se ganan, no se pierden y no se juega con ellas. Su orden es el número que se guarda: no se cambia.
- **Es parte del camino** (ADR 0020). La pieza y el acomodo van encima de la caja, y «atrás» o Escape deshacen un paso a la vez.
- **Se pinta a ratos.** Pintar un trompo de corrido trababa la pantalla. Ahora la pintura se detiene entre capas y `pinturero.js` le da unos milisegundos por cuadro, desde el menú. En la caja va a media resolución; la completa se pinta solo para el que se mira y se suelta al regresarlo.

- **Antes de abrirse, se ensaya.** Dibujarla compilaba un sombreador nuevo, el de la sombra, y con el procesador ocupado esa espera llegaba a segundos. Ahora se dibuja una vez desde el menú, donde nadie la ve.

## Qué no es todavía

Ni colección ni inventario: no hay premios, cantidades, rarezas ni forma de escoger con cuál juegas. Cuando llegue la colección, cada trompo va a necesitar su pinta completa guardada (ADR 0013) y un número propio. Entonces cambia la versión de la llave.

## Consecuencias

- Las pinturas de la caja se quedan en memoria aunque esté cerrada: abrirla otra vez no espera nada.
- Sobre la caja el sol va más alto que en el resto del patio. Con el de las cinco, sus paredes tapaban todo el paño.
- Cambiar las listas de `src/piezas/pinta.js` o las piezas del catálogo también les cambia la cara a las muestras.

## Verificación

`test/tesoros.test.js` prueba el acomodo, los lugares, la tapa y qué trompo se toca; `test/menu.test.js`, el camino. El recorrido `test/e2e/caja.js` gira, acomoda con dedo y con teclado, baja la tapa, toca el piso, recarga con un cuadro largo y regresa; `test/e2e/tesoros.js` abre y mira en cuatro tamaños, saca un trompo con la tapa abriéndose, quita el contexto WebGL y revisa que abrir y cerrar no junte texturas ni contextos.
