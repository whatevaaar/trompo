# ADR 0041 · Las pantallas de la cuadra

Estado: aceptada (2027-01-01). Conecta los ADR 0038 y 0039 y reemplaza el menú del ADR 0025, menos el raspado y el taller.

## Contexto

La campaña, la partida rápida y el guardado v2 estaban listos y nadie los usaba. El menú era una sola caja de cerillos con un cajón para escoger modo, rival y lugar, y el dueño sentía esas opciones «como un afterthought». Aprobó unas maquetas; aquí está cómo se volvieron juego.

## Decisión

### Las pantallas

```
Inicio ─┬─ raspar ─► vecino ─ ¡Va! ─► pelea ─► cómo quedó ─► la cuadra
        ├─ Ver el camino ─► la cuadra ─► vecino ─► taller
        ├─ Partida rápida ─► Jugar ─► pelea
        └─ Mis trompos
```

- **Dos raspones hasta pelear,** en la campaña y en la rápida. Lo que quedó a medias, uno.
- **La primera vez solo hay un trompo y una cajita.** Al vencer a Chícharo sale lo demás. Quien ya jugaba antes lo tiene todo desde el principio.
- **Se ve el ruedo de verdad.** El vecino y la rápida van sobre el lugar donde se va a jugar. Al empezar, la hoja se quita, la cámara se acomoda y la estampa se va a su lugar del marcador: no hay corte.
- **En la rápida se ponen y se quitan trompos,** parados en el ruedo. Quién toca y su color ya son los de la partida.
- **Tu trompo se ve como es** (`pintaDeTrompo`, ADR 0039): una ganada le cambia la forma, no la pintura.

### Página y dibujo

- **Las pantallas son página** (`src/interfaz/pantallas/`), con botones y opciones de verdad. Lo que es del juego se dibuja con lo del juego: el fondo es la escena, y las piezas, los trompos y las estampas son fotos que toma el mismo contexto de WebGL (`src/dibujo/fotos.js`).
- **Lo que tapa la página no cuenta para encuadrar.** Cada pantalla dice cuánto ocupa (`.pie`) y la cámara acomoda lo suyo en lo que queda (`libre`, en `src/dibujo/camara.js`). Sirve igual con la barra del navegador y acostado.
- **Un solo cerillo,** en plano, que se muda a la lija de la pantalla que se ve (`src/dibujo/lija/`). Las cuentas del raspado son las del ADR 0025; cambió con qué se dibuja.
- **Las pantallas no deciden.** `src/partida/cuadra.js` junta lo que hay que enseñar, `src/interfaz/dichos.js` dice cómo se lee, `src/paginas.js` los une y `src/rumbo.js` sabe a dónde se va. Nada del camino está escrito a mano: sale de `CAMPANAS`.
- **El color de un vecino sale de ti y de él,** no del azar (`semillasDe`). Por eso la pieza que se ve en el camino es la misma que te ganas.
- **El camino del historial es una pila** (`src/interfaz/camino.js`): cada entrada guarda por dónde se vino, y de la partida se puede ir a cualquier lado.
- **La cuadra cubre todo,** así que mientras se ve no se dibuja la escena.

### Lo que se dice

- **Antes de «¡Va!»** se ve qué arriesgas, qué ganas y de qué es la estampa. Si tienes una punta o un cuerpo ganado sin poner, lo dice: arriesgarlo hace dorada la estampa. **En la Azotea avisa que lo ligero sale volando,** en un letrero dorado si traes uno; también en la partida rápida (ADR 0037).
- **Al perder,** quién se quedó con qué y cómo regresa. «Otra vez» entra de una si no te piden nada; si te piden otra, primero se enseña.
- **Un trompo nuevo tiene su pantalla.** Si llegan dos, uno después del otro.
- **A quien ya jugaba** se le dice una vez que hay campaña y, si dejó una apuesta, que se canceló y su pieza sigue con él. Se repite hasta que lo cierre.
- **Si no se puede guardar,** se dice al abrir, y otra vez al acabar una partida.

### Lo que baja aparte

La primera descarga no alcanzaba (ADR 0001). Los vecinos (`careo.js`), el cajón del taller (`cajon.js`) y lo que talla el daño (`gubia.js`, ADR 0030) bajan en cuanto se ve el menú. Si los piden antes, esperan; si no llegan, se juega sin estampas. La app instalada los guarda.

### Para reemplazar el taller

Todo lo suyo entra y sale por `taller()` (`src/interfaz/taller.js`): `pon`, `cuadro`, `dice` y `ensena`. Lo 3D es `cajon.js`, que nadie más importa. Lo que se puede hacer con una pieza está en `armario.js`.

## Consecuencias

- Se fueron los cartones de modo, el interruptor de apuesta, el nivel del menú, el trato, la caja llena, pagar reparaciones y las siete muestras.
- Una ganada puesta no dice de quién era en el trompo: falta dibujar el sello (ADR 0039). En el taller sí se ve.
- Los dos trompos se nombran por su modelo de fábrica: «La Báscula» trae rotulado «La Seño».
- La invitación a instalar sale en Inicio, después de una partida, y no encima de cómo quedó.

## Verificación

`test/pantallas.test.js`: qué se enseña y cómo se dice, con juegos que hacen las reglas. `test/reta.test.js`: que se guarde y se cobre una vez. `test/menu.test.js`: la pila. Los recorridos: `cuadra.js`, la campaña completa ganando, perdiendo y a medias; `guardado.js`, guardados de verdad de versiones viejas, sin lugar, futuros, rotos y con dos pestañas; `tamanos.js`, nueve tamaños.
