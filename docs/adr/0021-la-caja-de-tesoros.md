# ADR 0021 · La caja de Tesoros guarda lugares, no trompos

Estado: aceptada (2026-12-30)

## Contexto

La colección todavía no existe (ADR 0007), pero hacía falta sentir cómo es tener varios trompos y acomodarlos. El dueño hizo una caja de madera con paño rojo y doce lugares. Hay que dejar claro qué es, para que nadie la tome por un inventario.

## Decisión

- **Guarda el acomodo y nada más:** doce números en `trompo.tesoros.1`. El 0 es tu trompo, del 1 al 7 las muestras y -1 un hueco. Si falta, sobra o se repite uno, se empieza con el acomodo inicial.
- **Tu trompo es el del taller:** se lee al abrir. La caja no lo copia ni lo cambia.
- **Las muestras son siete semillas fijas** (`MUESTRAS`, en `src/dibujo/retratos.js`), iguales para todos. No se ganan, no se pierden y no se juega con ellas. Su orden es el número que se guarda: no se cambia.
- **Se entra desde Inicio y es parte del camino** (ADR 0020). La pieza y el acomodo van encima de la caja, y «atrás» o Escape deshacen un paso a la vez. Todo se puede hacer sin arrastrar.
- **Los retratos usan el render de la mesa**, que está tapada y en pausa. Se pinta uno por cuadro y queda en un lienzo aparte. Un segundo contexto WebGL costaba memoria, y pintar los ocho juntos trababa la entrada.

## Qué no es todavía

Ni colección ni inventario: no hay premios, cantidades, rarezas ni forma de escoger con cuál juegas. Cuando llegue la colección, cada trompo va a necesitar su pinta completa guardada (ADR 0013) y un número propio. Entonces cambia la versión de la llave.

## Consecuencias

- Mientras la caja está abierta nadie más puede usar el lienzo de la mesa. Al cerrarla se vuelve a medir.
- Cambiar las listas de `src/piezas/pinta.js` o las piezas del catálogo también les cambia la cara a las muestras.

## Verificación

`test/tesoros.test.js` prueba el acomodo y `test/menu.test.js`, el camino. El recorrido `test/e2e/caja.js` abre, gira, acomoda con dedo y con teclado, recarga, regresa, quita el contexto WebGL y revisa que abrir y cerrar no junte texturas ni contextos.
