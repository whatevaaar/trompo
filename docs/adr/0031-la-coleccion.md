# ADR 0031 · La colección

Estado: aceptada (2026-12-31)

## Contexto

El ADR 0007 decidió que el desgaste se quede entre partidas, que se apueste y que haya taller. Faltaba decir qué es tener una pieza y cómo no perderla por un error del juego. Aquí están las reglas y el guardado. Todavía nada los usa.

## Decisión

### Hecho

- **Una pieza de la colección es un ejemplar:** número propio, lugar, modelo del catálogo, estado y si es inicial. Dos iguales son dos ejemplares. El número no se reutiliza, aunque la pieza ya no esté.
- **El juego inicial** es una de cada modelo, nueve en total. No se guarda: se arma del catálogo cada vez, así que no hay forma de perderlo. Con él salen los 27 armados.
- **Toda acción es una función pura:** recibe la colección y devuelve otra nueva, o el motivo por el que no se pudo. Nunca modifica la que recibió.
- **La reta tiene principio y fin.** Antes de la pelea, el rival escoge al azar una de tus ganadas puestas y tú una de las suyas. Queda anotada en la colección. Mientras dure, no se cambia, no se repara y no se empieza otra. Terminarla la borra: no se puede cobrar dos veces.
- **De a mentís no llama nada de esto.** Con puras iniciales puestas, `apuesta` contesta `puras-iniciales` y la partida es de a mentís.
- **El daño solo sube en la pelea.** Al terminar se queda en tus ganadas puestas, ganes o pierdas. La que se rompe o se pierde le deja su lugar a la inicial del mismo modelo: siempre traes un trompo completo.
- **Si rompiste la que ganaste, llega rota.** Una rota no se pone ni sirve de pago.
- **Taller:** marcada cuesta 1, rajada 2 y rota 3 (`PRECIO`, en `src/partida/taller.js`), y queda sana. Se paga con ganadas del mismo lugar, que no estén rotas ni puestas. No tienen que ser del mismo modelo: como ya tienes todas las iniciales, cualquier ganada es repetida.
- **Caben 60 ganadas** (`LIMITE`). La que ya no cabe se queda en `espera` y se guarda así. Hasta que se escoja cuál se va no se recibe ni se apuesta. Pagar en el taller también abre lugar.
- **Se guarda con versión** en `trompo.coleccion`, aparte de la ficha y del acomodo de Tesoros, que no cambian. La primera vez trae puesto lo que dice la ficha.
- **Al leer se valida pieza por pieza.** Se quita la que no existe en el catálogo y la que repite número. Si no se entiende cómo estaba, se queda rota: ni se pierde ni se regala. `aviso` dice si hubo que rescatar.
- **Lo de una versión más nueva no se pisa.** Se juega con las iniciales y guardar contesta que no.

Los datos viven en `src/piezas/` (`estados.js`, `coleccion.js` y `cofre.js`), para que la interfaz los pueda leer y guardar. Las reglas, en `src/partida/` (`apuesta.js` y `taller.js`): a las pantallas se las pasa `main.js` (ADR 0005).

### Falta

- **Las pantallas:** ver la colección, apostar, el taller y escoger cuál se va.
- **Conectar la pelea.** Tres cosas que hoy no hace:
  - `partida` empieza siempre con piezas sanas. Tiene que empezar con `danoDe` y con el estado de las del rival.
  - `anota` cambia la rota por un repuesto, también en la última ronda, y la rotura se olvida. Hay que juntar el daño con `peor` antes de cada `anota`.
  - Guardar al empezar la reta y al terminarla, no solo al final.
- **Cómo se consigue la primera ganada.** Con puras iniciales no se apuesta, y sin apostar no se gana. `recibe` ya sirve para darla; falta decidir cuándo. Lo mismo si todas las ganadas están rotas.
- **Qué pasa si se cierra el juego a media reta.** Se queda anotada. La interfaz puede usar `deshace`, que no cobra nada, o `termina` como derrota.
- **Qué trae apostado el rival:** sus piezas llegan como dato; nadie las escoge todavía.
- **Una sola fuente para el armado:** hoy manda la ficha (ADR 0013). Al conectar, mandan las piezas puestas.
- **La pinta de una ganada.** El ejemplar no la guarda. Si se va a ver distinta, se agrega con otra versión.
- **Los materiales**, que el catálogo no tiene.

## Consecuencias

- **No es a prueba de trampas.** Está en el aparato, en texto, y cualquiera lo puede editar o copiar. La validación protege de errores, no de personas. Mientras se juegue contra manos simuladas, quien hace trampa solo se engaña a sí mismo. Apostar entre personas pide un servidor (ADR 0028).
- Dos pestañas abiertas guardan una encima de la otra. Por eso hay que leer antes de cada acción, y no quedarse con una copia.
- Retirar un modelo del catálogo borra las ganadas de ese modelo en la siguiente lectura. Antes habría que cambiarlas por otro.
- El orden de `ESTADOS` se guarda como número: no se cambia.

## Verificación

`test/coleccion.test.js`: cada regla y cada motivo de rechazo; secuencias al azar con semilla que llevan aparte la cuenta de qué ejemplares debe haber, con todo congelado para que nada se modifique; miles de guardados descompuestos; y que la ficha y el acomodo sigan igual.
