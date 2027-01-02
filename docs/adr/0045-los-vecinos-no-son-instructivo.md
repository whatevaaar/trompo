# ADR 0045 · Los vecinos no son instructivo

Estado: aceptada (2027-01-02). Reemplaza «Lo que se dice» del ADR 0041 en lo que dicen el vecino, el aviso de la Azotea y el final. El ADR 0048 cambia las reglas de la apuesta.

## Contexto

Jugando, el dueño encontró las pantallas llenas de información repetida: la apuesta se leía en el globo, en la lista y abajo. Los vecinos recitaban reglas («Si te gano, me quedo con tu cuerpo alto») y eso les quitaba la personalidad. El aviso de la Azotea («Tu cuerpo alto aquí sale volando: ponte otro») decía cómo jugar y castigaba un trompo sin razón.

## Decisión

- **Un vecino nunca explica el juego.** Dice tres cosas suyas: al verte, cuando te gana y cuando le ganas (`src/interfaz/voces.js`). Son del guion, que sigue en borrador: cambiarlas es cambiar ese archivo.
- **Cada dato se dice una vez.** Lo que arriesgas, ganas o recuperas está en la lista con sus dibujos, y en ningún otro lado.
- **Abajo de «¡Va!» no hay nota,** salvo cuando no se puede jugar: ahí dice por qué.
- **No hay avisos de qué trompo conviene,** ni en la campaña ni en la rápida.
- **Al acabar** se lee quién ganó, qué dice el vecino y, si pasó, qué se te rompió. Ya no se promete que lo perdido regresa «como nuevo».
- **La junta** explica sus puntos en un renglón.

## Consecuencias

- Las reglas de la apuesta son las del ADR 0038: aquí solo cambia lo que se lee. Lo perdido todavía regresa compuesto.
- Que arriesgar hace dorada la estampa ya solo se ve en la lista.
- Chícharo habla de El Renegado aunque vayas con otro trompo.

## Verificación

`test/pantallas.test.js`: los siete tienen voz y ninguna nombra piezas, estampas ni reglas. `test/e2e/cuadra.js`, `tamanos.js` y `dano.js`: que se vea y que quepa.
