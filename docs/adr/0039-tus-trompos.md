# ADR 0039 · Tus trompos, su pinta y el guardado v2

Estado: aceptada (2027-01-01). Están los datos, el guardado y sus pruebas; **todavía no se conecta** al juego. Mientras tanto, siguen los ADR 0013, 0021, 0031 y 0032.

## Contexto

Hoy hay un solo trompo, repartido en tres textos: la ficha, la colección y el acomodo de la caja. Su pinta es una semilla, así que mover una lista le cambia la cara. La campaña (ADR 0038) da trompos completos y pinturas, y nadie puede perder lo que ya tenía.

## Decisión

### Trompos

- **Cada uno tiene** número, nombre, mano, familia, modelo, pinta y sus tres piezas puestas. Uno está activo. La caja tiene doce lugares; las muestras ceden el suyo si hace falta.
- **Una ganada está en un solo trompo o en el cajón,** o la tiene un vecino durante la campaña. Las de siempre pueden ir en varios a la vez.
- **Un trompo nunca se pierde.** La apuesta se lleva una pieza y su hueco lo llena una de siempre. Si los doce lugares fueran tuyos, el trece se queda fuera de la caja, pero existe.
- **Quien empieza trae tres piezas de siempre:** bola, panzón y plana. Quien ya jugaba conserva las nueve.

### Pinta

- **Se guarda por campos:** colores, letra, adorno, cono y madera, más la semilla de sus raspones, su veta y sus grietas. La madera va por su nombre y no por su color. Cambiar las listas de `src/piezas/pinta.js` ya no le cambia la cara a nadie.
- **Qué se puede escoger son datos** (`OPCIONES`, en `src/piezas/pintado.js`). Las dos juntas abren una tinta cada una, turquesa y rosa, para los cuatro colores.
- **El nombre siempre se lee** (`seLee`): la letra resalta del fondo, o una de las dos del contorno de tinta. La letra y los filetes no pueden ser del color del fondo. La tapa no toca al nombre: es libre.
- **Turquesa y rosa se parecen a azul y a rojo.** Para escogerle color a un vecino, la pinta pasa antes por `paraRivales`.
- **Una ganada ya no repinta tu trompo:** lleva el sello de su vecino (`src/piezas/sello.js`). Lo que se dibuja hoy no cambia; `comoHoy` da exactamente eso.

### Familias

- La de hoy es `patio`. Vienen `merced/bascula`, `ring/candado` y `atomicos/canica-7` (`src/piezas/familias.js`, ADR 0040). **Son pura apariencia** (ADR 0010).
- **El arte de una familia especial es fijo:** se le cambian el nombre, las piezas y la mano, pero no la pinta.
- **Un modelo desconocido se conserva tal cual y se dibuja como del patio,** con la pinta por campos que lleva guardada: el trompo es de una versión más nueva, no basura. Mientras no ha bajado el arte de uno conocido, también se ve como uno de siempre.
- **Cómo se ve un trompo** lo contesta solo `pintaDeTrompo` (`src/piezas/sello.js`). Sin nombre tuyo, uno especial lleva el de fábrica. Sus piezas ganadas no lo repintan, tampoco hoy.

### Guardado

- **Un solo texto,** `trompo.juego`, con `v: 2` (`src/interfaz/archivo.js`). El sonido, las pistas y los demás avisos siguen en sus llaves.
- **Lo de antes no se borra ni se toca:** es el respaldo. Se escribe lo nuevo y se vuelve a leer; si no quedó idéntico, se regresa lo que había y se juega en la memoria.
- **Mudarse no usa azar:** hacerlo dos veces da lo mismo. Pasan las piezas con su número, su daño y su origen, también las que esperaban lugar; el nombre, la mano, la pinta, el lugar en la caja, los regalos ya dados, y el lugar y el nivel escogidos. La campaña empieza en el paso 1.
- **Una reta de a devis pendiente se cancela sin cobrar:** la pieza se queda contigo, con el daño de antes de empezarla.
- **Se lee parte por parte.** Lo que no se entiende se arregla o se quita sin llevarse a lo demás, y el texto dañado se aparta en `trompo.juego.roto` antes de escribir encima.
- **Lo de una versión futura no se pisa,** ni en lo nuevo ni en lo de antes.
- **Dos pestañas:** cada acción vuelve a leer. La que no pudo guardar no escribe encima de la otra.
- **Una versión vieja del juego, abierta después,** sigue con lo suyo sin ver lo nuevo. Las piezas que se ganen ahí entran al cajón la siguiente vez, una sola vez; lo que allá se pierda o se gaste, aquí se conserva. El nombre, la pinta y las reparaciones de allá no pasan.
- **Agregar una campaña, una pintura o un campo sube la versión.** Si no, una pestaña vieja lo borraría al guardar. Una familia nueva no hace falta: se conserva.

## Qué reemplaza, cuando se conecte

- Del ADR 0013: la ficha y que la pinta salga de su semilla.
- Del ADR 0021: que la caja guarde solo el acomodo, y `trompo.tesoros.1`.
- Del ADR 0031: `trompo.coleccion`, y las nueve iniciales para quien empieza.
- Del ADR 0032: que una ganada repinte tu trompo.

## Consecuencias

- Quien traiga ganadas puestas verá regresar su propia pintura cuando se dibujen los sellos. La suya es la que se guarda, no la mezcla.
- Sigue sin ser a prueba de trampas (ADR 0031).
- Dos pestañas que escriban en el mismo instante todavía pueden pisarse: `localStorage` no tiene candados.

## Verificación

`test/mudanza.test.js`, con guardados que escribió de verdad cada versión del juego (`test/guardados.json`): se mudan completos, se ven igual y dos veces dan lo mismo; cortados en cualquier punto, sin lugar, sin permiso, releídos mal, futuros, con dos pestañas y con una versión vieja abierta después; y dos mil descompuestos al azar. `test/pintado.test.js`: las combinaciones que se leen.
