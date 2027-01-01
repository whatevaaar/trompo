# ADR 0031 · La colección

Estado: aceptada (2026-12-31). La reemplazan los ADR 0038 y 0039; lo guardado así solo se lee, para mudarlo.

## Contexto

El ADR 0007 decidió que el desgaste se quede entre partidas, que se apueste y que haya taller. Faltaba decir qué es tener una pieza y cómo no perderla por un error del juego. Aquí están las reglas y el guardado. El menú los usa (ADR 0032) y la pelea también (ADR 0034).

## Decisión

### Hecho

- **Una pieza de la colección es un ejemplar:** número propio, lugar, modelo del catálogo, estado, pinta de origen y si es inicial. Dos iguales son dos ejemplares. El número no se reutiliza, aunque la pieza ya no esté.
- **Una ganada se ve como el trompo del que salió.** Guarda de qué vecino era y la semilla de su pinta, para dibujarla siempre igual. Es la razón para ponérsela mientras no haya materiales. No juega (ADR 0010), y las iniciales no traen. El vecino se guarda por su id: `clavo`, `chicharo`, `paloma`, `cuete`, `chispa`, `aguja` o `seno` (`VECINOS`, en `src/piezas/trofeos.js`). Queda en los teléfonos: no se cambia.
- **El juego inicial** es una de cada modelo, nueve en total. No se guarda: se arma del catálogo cada vez, así que no hay forma de perderlo. Con él salen los 27 armados.
- **Toda acción es una función pura:** recibe la colección y devuelve otra nueva, o el motivo por el que no se pudo. Nunca modifica la que recibió.
- **La reta tiene principio y fin.** Antes de la pelea, el rival escoge una de tus ganadas puestas, según su antojo (ADR 0034), y tú una de las suyas. Queda anotada en la colección. Mientras dure, no se cambia, no se repara y no se empieza otra. Terminarla la borra: no se puede cobrar dos veces.
- **Cerrar a media reta no cuesta nada, y tampoco sirve para escoger.** La reta se guarda con sus dos piezas, el rival completo, el lugar y el nivel. Al acabar cada ronda se anota también cómo va (ADR 0034). Al volver se juega esa misma, desde la última ronda acabada. `deshace` es solo para la que ya no se puede reanudar, por ejemplo porque ese vecino ya no existe: no es un botón de cancelar.
- **Los vecinos regalan.** La primera vez que le ganas una partida a cada uno, te da una pieza. Después, quien sea te da otra si le ganas y no te queda ninguna ganada útil: ninguna, o todas rotas. Es una de las tres que trae, al azar y sana. Nunca son dos por la misma partida. De ahí sale la primera ganada, porque con puras iniciales no se apuesta.
- **El regalo no es la apuesta.** Cuenta de a mentís (`gana`) y de a devis (`termina`, en el mismo paso que cobra). Lo apostado llega aparte, y cuenta para saber si te quedó alguna útil.
- **De a mentís solo puede llegar un regalo.** Con puras iniciales puestas, `apuesta` contesta `puras-iniciales` y la partida es de a mentís.
- **El daño solo sube en la pelea.** Al terminar se queda en tus ganadas puestas, ganes o pierdas. La que se rompe o se pierde le deja su lugar a la inicial del mismo modelo: siempre traes un trompo completo.
- **Si rompiste la que ganaste, llega rota.** Una rota no se pone ni sirve de pago.
- **Taller:** marcada cuesta 1, rajada 2 y rota 3 (`PRECIO`, en `src/partida/taller.js`), y queda sana. Se paga con ganadas del mismo lugar, que no estén rotas ni puestas. No tienen que ser del mismo modelo: como ya tienes todas las iniciales, cualquier ganada es repetida.
- **Caben 60 ganadas** (`LIMITE`). Las que ya no caben se quedan en `espera` y se guardan así; pueden ser dos, la apostada y la regalada. Hasta que se escoja cuáles se van no se apuesta. De a mentís sí se juega, y su regalo también espera. Pagar en el taller también abre lugar.
- **Se guarda con versión** en `trompo.coleccion`, aparte de la ficha y del acomodo de Tesoros, que no cambian. La primera vez trae puesto lo que dice la ficha, y desde ahí manda la colección (ADR 0032).
- **Al leer se valida pieza por pieza.** Se quita la que no existe en el catálogo y la que repite número. Si no se entiende cómo estaba, se queda rota: ni se pierde ni se regala. Si no se entiende su origen, se queda sin él. Una reta incompleta se quita sin cobrar nada. `aviso` dice si hubo que rescatar.
- **Lo de una versión más nueva no se pisa.** Se juega con las iniciales y guardar contesta que no.

Los datos viven en `src/piezas/` (`estados.js`, `coleccion.js` y `cofre.js`), para que la interfaz los pueda leer y guardar. Las reglas, en `src/partida/` (`apuesta.js`, `regalo.js` y `taller.js`): a las pantallas se las pasa `main.js` (ADR 0005).

### Cómo se conecta la pelea

Lo hace `src/reta.js` (ADR 0034). El orden importa:

1. Leer la colección. Si trae `reta`, se juega esa, con su rival y desde donde iba (`desdeDonde`). Si no, `apuesta`; si contesta `puras-iniciales`, es de a mentís.
2. De a devis, **guardar antes del primer tiro**. Así cerrar no borra la reta.
3. Crear la `partida` y cambiar sus piezas sanas: las tuyas por `danoDe` y las del rival por los estados de `reta.rival`. Empezar con esos mismos números una cuenta de daño por lado.
4. Al acabar cada ronda, también la última: **primero** `peor(cuenta, partida.piezas[lado])` en los dos lados, y **después** `anota`. `anota` cambia la rota por un repuesto: al revés, la rotura se olvida. Si la partida no se decide ahí, `sigue` anota en la reta el marcador, quién abre, las piezas y las dos cuentas, y se guarda antes de enseñar el cierre.
5. Cuando `partida.gana` ya no es `null`, volver a leer la colección, llamar `termina` con las dos cuentas y guardar. De a mentís no se llama `termina`: si ganaste, `gana`, y guardar.
6. Con lo ya guardado, enseñar lo que cambió: el `regalo` y, si hay algo en `espera`, escoger cuál se va.

### Falta

- **Los materiales**, que el catálogo no tiene.

## Consecuencias

- **No es a prueba de trampas.** Está en el aparato, en texto, y cualquiera lo puede editar o copiar. La validación protege de errores, no de personas. Mientras se juegue contra manos simuladas, quien hace trampa solo se engaña a sí mismo. Apostar entre personas pide un servidor (ADR 0028).
- Quien va perdiendo una ronda puede cerrar y repetirla, cuantas veces quiera; lo ya acabado no se borra. Se acepta: es peor quitarle una ronda a quien le entró una llamada.
- La pinta sale de su semilla: cambiar las listas de `src/piezas/pinta.js` les cambia la cara a las ganadas, como a los trompos guardados (ADR 0013).
- Dos pestañas abiertas guardan una encima de la otra. Por eso hay que leer antes de cada acción, y no quedarse con una copia.
- Retirar un modelo del catálogo borra las ganadas de ese modelo en la siguiente lectura. Antes habría que cambiarlas por otro.
- El orden de `ESTADOS` se guarda como número: no se cambia.

## Verificación

`test/coleccion.test.js`: cada regla y cada motivo de rechazo; secuencias al azar con semilla que llevan aparte la cuenta de qué ejemplares debe haber, con todo congelado para que nada se modifique; los regalos, contados también aparte; miles de guardados descompuestos; que una reta pendiente se lea completa; y que la ficha y el acomodo sigan igual.
