# ADR 0020 · El menú son tres pantallas, y lo que se escoge son datos

Estado: aceptada (2026-12-30). El ADR 0025 reemplaza cómo se ven las pantallas y los dos toques para jugar; el camino, los datos y la salida siguen vigentes. El ADR 0041 reemplaza las tres pantallas y sus grupos de opciones; «atrás», las dos entradas de la partida y confirmar la salida siguen.

## Contexto

Nombre, piezas, cuerda, rival y jugar vivían en un solo formulario, ya sin espacio. Vienen la personalización a fondo, las partidas de tres o más trompos y los escenarios. Tampoco se podía salir de una partida empezada.

## Decisión

- **Tres pantallas:** Inicio (la portada), Tu trompo (cómo es el tuyo) y La reta (contra quién, dónde (ADR 0022) y, después, cuántos). Lo que se queda contigo va en Tu trompo; lo que cambia de una partida a otra, en La reta.
- **De Inicio a jugar, dos toques.** La reta recuerda lo último que escogiste. Lo nuevo entra con un valor inicial y no agrega un paso.
- **Un grupo de opciones es un dato** en `GRUPOS` (`src/interfaz/opciones.js`): se dibuja, se guarda en la ficha y se recuerda sin más código. Si no caben, los grupos se recorren y los botones se quedan a la vista. Lo que no existe no se anuncia.
- **El camino es el historial del navegador** (`src/interfaz/camino.js`), porque «atrás» es un botón del teléfono y no nuestro. Cada pantalla apila una entrada. La partida apila dos: la de abajo recibe el «atrás» y da tiempo de preguntar sin haber salido.
- **Salir a media partida se confirma** y, mientras pregunta, la ronda espera. El botón va arriba, debajo de tu nombre: lejos del pulgar y de donde se da el latigazo. Acabada la partida no se pregunta: «Otra vez» o «Salir». De a devis, salir es dejarla para al rato o rajarse (ADR 0034).
- **La ficha no cambia de forma** (ADR 0013): lo guardado antes sigue cargando.

## Consecuencias

- `body[data-fase]` sigue diciendo en qué va la partida; el menú completo es la fase `arma`. La ronda no sabe de pantallas.
- El `id` de un grupo y el de cada opción quedan guardados en los teléfonos: no se renombran.
- Contra otra persona la ronda no podrá esperar mientras alguien decide si sale. Habrá que revisarlo entonces.

## Verificación

`test/menu.test.js` prueba el camino con un historial de mentiras, los datos y la ficha anterior. El recorrido `test/e2e/menu.js` revisa que nada se corte ni mida menos de 44 px en cuatro tamaños, el botón de atrás, la salida a media partida y «Otra vez».
