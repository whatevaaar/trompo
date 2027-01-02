# ADR 0032 · Lo ganado va en Tu trompo

Estado: aceptada (2026-12-31). El ADR 0038 quita reparar y pagar, y el 0041 deja de repintar tu trompo con lo ganado. El ADR 0042 reemplaza el cajón por una pantalla y le pone a cada ganada el sello de su vecino.

## Contexto

La colección ya tenía reglas y guardado (ADR 0031), pero no se veía. Además había dos fuentes para el armado: la ficha y las piezas puestas.

## Decisión

### Dónde se ve

- **En el cajón «Tu trompo», no en un inventario aparte.** Las ganadas van en la hilera de su lugar, después de las iniciales. La caja de Tesoros no cambia.
- **Quien no ha ganado nada ve lo de siempre:** ni huecos, ni candados, ni contadores.
- **Si no caben, la hilera se recorre con el dedo.** Las casillas se angostan un poco para que se asome la siguiente, en chico y sin letrero, y una flecha de oro dice para dónde hay más. Los letreros no se achican con su casilla y van delante de la pieza, para leerse completos. Jalar una hilera así no mueve la funda; en las demás, sí, como antes.
- **Lo que no se ve no existe.** Solo se arman las casillas a la vista y una de cada lado (`src/dibujo/cerillera/hilera.js`), y se pintan a ratos.

### Cómo se ve

- **Una ganada lleva la pintura de su origen:** el cuerpo, su pintura con el nombre del vecino; la cabeza y la punta, franjas con sus colores (`src/dibujo/esmalte.js`), porque en un trompo armado casi no llevan pintura y se confundirían con las iniciales. La punta trae además su pedazo de cono. Sin origen, la pinta sale de su número: siempre la misma.
- **Su daño se ve** con las grietas del ADR 0030, las mismas que en el trompo, pero más gordas. La rota está caída y su letrero va en rojo oscuro con tache: nunca solo el color.
- **Puesta, esa parte de tu trompo se ve así** (`conTrofeos`, en `src/piezas/pinta.js`). Del cuerpo salen juntos la base, la letra, los filetes y el adorno: son combinaciones escogidas a mano, así que el nombre siempre se lee. El nombre y su tipo de letra son los tuyos. El cono va con la punta, como sus grietas.

### Reparar

- **Una sola acción.** Al escoger una dañada, la solapa se parte: a un lado el nombre y al otro «Reparar», con el precio en piezas dibujadas. Si no alcanza, las que faltan van huecas, el botón se apaga y un letrero lo dice: «Te faltan 2 puntas repetidas».
- **Pagar es otra pantalla del mismo cajón** (`paga`, encima de `taller` en el camino). Se escogen las que se van y se confirma con «Pagar». «Mejor no», «atrás», Escape y tocar afuera regresan sin gastar. Escoger una de más suelta la primera.

### Qué manda

- **Las piezas puestas de la colección son la única fuente del armado.** La ficha guarda la pinta, el nombre, la mano, el rival y el lugar.
- **La migración:** la primera vez, las piezas de la ficha pasan a la colección. La ficha las suelta solo cuando la colección ya se guardó.
- **Se lee antes de cada acción**, porque otra pestaña pudo cambiarla. Si no se puede guardar, se juega con lo que hay en la memoria. Si es de una versión futura, tampoco se pisa.
- **El id de un vecino** en el origen es el de `VECINOS` (`src/piezas/trofeos.js`). Queda guardado: no se cambia.

### Con teclado y lector de pantalla

Una ganada es un radio más de su lugar. La rota es un botón, porque no se puede poner. Las que están fuera de la hilera se alcanzan con el teclado, y la hilera corre hasta ellas. Cada una dice su modelo, de quién era y cómo está.

## Consecuencias

- Cambiar el cuerpo por uno ganado repinta el trompo, igual que «Otra pinta».
- El nombre propio se conserva, pero el color de tu trompo ya puede ser el de un vecino. El rival se escoge contra lo que se ve.
- De a mentís, una pieza dañada se ve dañada en el menú y entra sana a la pelea (ADR 0034).
- Una versión anterior del juego no entiende la ficha sin piezas: pone las de entrada.

## Verificación

`test/armario.test.js`: la migración, la versión futura, sin dónde guardar, otra pestaña, el pago y de dónde sale cada color. El recorrido `test/e2e/coleccion.js`: sin ganadas, con veinte en una hilera, ponerse una, la rota, sin que alcance, pagar y cancelar, con dedo y con teclado.
