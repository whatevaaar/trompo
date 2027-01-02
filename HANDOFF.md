# HANDOFF · Trompo

> La referencia viva: solo lo vigente. El porqué de cada decisión está en `docs/adr/`.

## Estado (2 ene 2027)

La primera vez llega por correo una caja con una carta de tu abuelo y su trompo, El Renegado; lo limpias, le hallas tres golpes y te vas a la cuadra (ADR 0044). La carta se vuelve a leer desde Inicio.

Juegas «La cuadra»: nueve pasos contra los vecinos, en orden, y al final te llevas un trompo (ADR 0038). Inicio enseña tu trompo y una cajita de cerillos con lo que sigue; se raspa para avanzar. El camino es una calle derecha, con tu trompo parado donde vas, y a los ya vencidos se les repite por gusto (ADR 0046); en cada vecino se ve tu trompo frente al suyo, sobre el ruedo donde se va a jugar; al acabar, una hoja dice qué llegó o qué se fue (ADR 0041). **Se apuestan trompos completos y se pierden para siempre** (ADR 0047): vas con uno ganado y el que gane se queda con los dos. El Renegado no se apuesta, y las piezas son solo para él. Por ahora tienen trompo único Chícharo, que te lo da al vencerlo (El Grillo), y Don Clavo (El Yunque). Aparte está la partida rápida, contra uno o dos, a tres niveles y en cuatro lugares, sin nada en juego. Quien empieza solo ve el trompo y la cajita hasta vencer a Chícharo.

Todo lo tuyo vive en un solo texto, `trompo.juego` (ADR 0039): tus trompos, sus piezas, su pinta por campos, tu caja y la campaña. Lo de versiones anteriores se muda solo y no se borra; a quien ya jugaba se le dice una vez. Una partida de campaña a medias se sigue desde la última ronda.

La mecánica: física 3D con bordo, jalón en tres zonas y hacia el lado que quieras girar (ADR 0043), embestida, plantarse y picada, que se contestan entre sí (ADR 0017 y 0018), desgaste y 27 armados cuyas puntas y cuerpos se distinguen en la pelea (la cabeza es de adorno, ADR 0037), con el estilo «Patio dibujado» (ADR 0011) y la paleta «Lotería» (ADR 0024). Los gestos se enseñan con pistas mientras juegas (ADR 0019). Cuatro lugares: el Patio y la Cancha solo cambian el aspecto; la Carpintería tiene montones de aserrín (ADR 0033), y la Azotea no tiene bordo y caerse pierde la ronda (ADR 0026). Siete vecinos que hacen gestos y juegan a su modo (ADR 0027 y 0029). Contra dos se juega a tres puntos, con cerillos (ADR 0035 y 0036). Suena (ADR 0023), el daño se ve (ADR 0030) y se instala como app, sin internet (ADR 0028).

El taller es una pantalla completa (ADR 0042): tocas una pieza y tu trompo se la prueba ahí mismo, se compara con la que trae y «Échalo» la echa con la física de verdad. Al lado está la mesa de pintura, con color, letra, adorno, cono y madera por separado. Cada pieza ganada lleva quemado el fierro de su vecino. La caja de Tesoros enseña tus trompos y ahí se escoge con cuál juegas (ADR 0021); en la tapa van las estampas. Hay tres familias y cinco modelos (ADR 0040); tres se ganan en la campaña: El Grillo, El Yunque y La Báscula.

## Visión

- **Piso:** cualquiera echa a andar un trompo. **Techo:** picar, golpear sin perder giro, montarse en otro.
- La física 3D es la esencia: lo interesante sale de ella y no de reglas.
- Tu trompo se siente tuyo y se ve distinto a otro con las mismas piezas.
- Vertical y para teléfono. Web en Vercel para ir rápido; después, app con hápticos nativos.

## Qué sigue

La historia va primero: que cada vecino cuente algo de tu abuelo y de quién es cada golpe, y que eso se junte en el reverso de la carta (ADR 0044).

1. **Que la ronda se pelee:** ya están la embestida, plantarse y la picada. Falta probarlas con dedos reales y afinar cuánto tiempo da para contestar.
2. **Que se sienta:** ya hay sonido, remate y daño que se ve. Falta escucharlos, verlos y afinarlos en teléfonos.
3. **Relieve de los escenarios:** ya están el barranco de la Azotea y los montones de la Carpintería. Falta sentirlos con dedos reales.
4. **Rivales con maña:** ya la tienen (ADR 0029). Falta probarlos con dedos reales y el tercer lado del triángulo de estilos: un andariego que le gane al picador esquivando (ADR 0009).
5. **Prueba con cinco personas ajenas**, en su teléfono. Si no piden otra partida, se vuelve al 1.
6. **Contra dos:** ya se juega en la rápida y en las juntas (ADR 0035 y 0036). Falta probarlo con dedos reales. Ya se ofrece en los cuatro lugares (ADR 0038).
7. **Que se note con personas qué hace cada pieza** (ADR 0037 y 0042): hoy lo dicen manos simuladas.
8. **Probar el taller y la pintura con personas:** abajo, en Pendientes.
9. **Materiales** (ADR 0040).
10. **App.**

## Pendientes

- **La apuesta va a la mitad** (ADR 0047). Faltan los trompos únicos de los otros cinco vecinos. Mientras, quien pierde El Grillo no tiene qué apostar hasta La Báscula, y Canica 7 y El Candado no se ganan en ningún lado. Falta pasar la cabeza a la pintura, como adorno, y darles otro premio a los pasos que dan cabezas.
- Los nombres de El Grillo y El Yunque, y lo que dicen los vecinos al entregar su trompo (`entrega`, en `src/interfaz/voces.js`), no los ha revisado el dueño.
- La apertura solo se ha visto con dedo simulado: falta saber en un teléfono si se siente, si sobra alguna escena, si 11 segundos de camión son muchos y si suena bien.
- La app instalada solo se ha probado en Chromium de escritorio. En iPhone falta todo: agregarla a inicio, la imagen de arranque, la hora sobre el cielo, las orillas y que se actualice. En Android falta el aviso de verdad y el «atrás» en pantalla completa.
- En iPhone, la app no comparte lo guardado con Safari: se empieza con otro trompo. El ADR 0028 propone cómo traérselo.
- Protección de `main` en GitHub.
- El estilo corre a 60 cuadros en computadora; falta medirlo en un teléfono de gama media, también al cambiar de lugar.
- Las pantallas solo se han probado con dedo simulado y en Chromium: faltan iPhone, un lector de pantalla y cinco personas que no conozcan el juego. Qué preguntar: si entienden qué se juegan antes de «¡Va!», si saben qué les toca al ver el camino y cuántas veces repiten un paso antes de dejarlo.
- Las fotos de la página se toman de a 6 ms por cuadro: falta ver en un teléfono de gama media cuánto tardan las del camino.
- «Tierra», el raspado de los trompos, se escogió de oído con clavo contra bola; la punta chata y el cuerpo ancho nadie los ha oído.
- Falta oír el resto en iPhone y Android: volumen, si cansa, y que regrese después de una llamada.
- Los vecinos nadie los ha visto en un teléfono: falta saber si sus gestos se notan sin distraer y si la presentación cansa (`TIEMPO`, en `src/dibujo/rivales/careo.js`).
- Las mañas solo las han jugado manos simuladas: falta saber si se reconocen sin ver el nombre.
- Tres defectos que se dejaron porque arreglarlos mueve las cifras del balance: una mano adelanta su embestida como si su trompo pesara 75 g (`embisteCon`, en `src/partida/manos.js`); `adivina` (`src/partida/manos.js`) le cambia un poco la velocidad vertical al rival al calcular a dónde va, y en `tools/juega.js` el lado 1 ve los avisos del otro 0.1 s antes. `tools/manas.js` alterna los lados por eso.
- El daño nadie lo ha visto en un teléfono: falta saber si en la pelea se entiende que la punta está chueca porque el trompo cojea, y cuánto tarda en tallarse al empezar.
- El gesto solo se ha probado con mouse simulado: sus umbrales (`GESTO` y `LATIGO`, en `src/entrada/gesto.js`) piden dedos reales. Sobre todo, dónde empieza «con madre» y qué tan rápido hay que ir para despegarse estando plantado (`ultimo`).
- El lado del giro (ADR 0043) solo se ha jalado con mouse: falta saber si en un teléfono sale natural jalar de lado, si alcanzan los 12 grados de `GESTO.abre` y si sin las flechas del piso, que se quitaron, todavía se nota para dónde gira cada quien.
- El barranco solo lo han jugado manos simuladas. Falta sentirlo en un teléfono: si la orilla da miedo, si la cámara de la caída marea y si «con madre» ahí es demasiado (ADR 0026).
- Los montones solo los han jugado manos simuladas: falta saber si en un teléfono se ven como bultos y si la subida se siente (ADR 0033).
- En la bolita esconderse no paga entre manos iguales (29 % en el Patio, con tope de 30), y en la Azotea da lo mismo que pelear. Contra El Cuete y Paloma, en la Cancha, a la mano experta parece que sí: 57 contra 45 %, con 240 partidas y error de 3 puntos. Falta medirlo con más. Las parejas de vecinos por lugar están en `src/partida/parejas.js` y qué metas se movieron, en el ADR 0035.
- La bolita nadie la ha jugado en un teléfono: falta saber si con tres se entiende quién ataca a quién, si la flechita basta para hallar el tuyo, si los cerillos se leen y cómo corre con tres en gama media (ADR 0036).
- Las familias nuevas solo se han visto en computadora: falta verlas en un teléfono y preguntar cuál se llevarían.
- El taller y la pintura solo se han probado con dedo simulado y en Chromium. Falta saber: si se entiende que tocar es probarse y no ponerse, si «se ladea» se lee como bueno o malo, si reconocen de quién es cada fierro y cuánto tarda en repintarse en gama media (`RATO`, en `src/dibujo/repinte.js`).
- El guardado v2 se ha probado en Node y en Chromium con guardados de versiones viejas: falta en Safari y en modo privado.
- El carácter de las piezas lo midió una mano simulada, con un corte puesto por nosotros: falta que una persona diga sin ayuda qué cambia con el clavo o con el ancho (ADR 0037).
- En la Azotea lo ligero sale volando: los 27 armados van de 30 a 67 % (chata y alto, el peor; bola y ancho, el mejor), cuando antes iban de 40 a 61. Ya no se avisa antes de jugar (ADR 0045). Ahí la compuerta no revisa los 27 armados.
- La curva de la campaña la midieron manos simuladas (ADR 0038): falta que la juegue gente. Cada paso se afina con `nivel` y `mano` en `src/piezas/campanas.js`, y se mide con `node tools/campana.js`.
- Quitarse de la picada de Doña Aguja casi no sirve con piezas sanas (1 punto). Si la suelta más seguido (`guarda` de 0.03 a 0.15) sirve 7, pero deja de guardarla para el plantado, que es en lo que se le reconoce: baja de 59 a 31 %, y la compuerta pide 45.
- Los nombres de piezas y acciones son provisionales.

## Cómo se trabaja

- La apertura se dibuja en `src/dibujo/apertura/` y se toca en `src/interfaz/apertura/`; `src/apertura.js` dice cuándo sale. Para verla otra vez, borra `trompo.apertura` del guardado del navegador. La carta está en `src/piezas/carta.js`.
- Ningún color se escribe fuera de `src/piezas/tintas.js`; lo revisa `npm run check:repo` (ADR 0024). Los oficios de cada tinta están ahí mismo.
- Una rama y un PR por fase, y se integra solo en verde (ADR 0003). En borrador el CI solo corre lo barato: márcalo como listo y espera la corrida completa.
- Cada función trae sus pruebas. Al tocar física, piezas, acciones o manos, corre `npm run balance`.
- El tuning vive en tablas con nombre: `PISO`, `BORDO`, `BARRANCO` y `LOMA` (`src/fisica/relieve.js`), `CHOQUE` (`src/fisica/mundo.js`), `ORILLA` (`src/partida/orilla.js`), `CAMINO` (`src/partida/lomas.js`), `CUERDA` y `JALON` (`src/partida/lanzar.js`), `EMBESTIDA` (`src/partida/embestida.js`), `PLANTARSE` (`src/partida/plantarse.js`), `PICADA` (`src/partida/picada.js`), `AGUANTE` (`src/partida/dano.js`), `MANAS` (`src/partida/manas.js`), `ESTILO` (`src/partida/estilo.js`), `ATIENDE` y `CALMA` (`src/partida/atiende.js`), `FUERA` (`src/partida/fuera.js`), `PUNTOS` (`src/partida/puntos.js`), `PAREJAS` (`src/partida/parejas.js`), `APURA` (`src/pelea.js`) y el catálogo (`src/piezas/catalogo.js`).
- Qué se nota de cada pieza lo dice `node tools/piezas.js`; `datos`, las cifras que van en `src/piezas/caracter.js`. Si mueves una pieza, vuelve a escribirlas y busca los extremos de la Carpintería con `node tools/monticulos.js campo`.
- Para cambiar un sonido, edita su receta (`src/efectos/recetas.js`) y corre `npm run sonido`: lo mide y deja los WAV en `artifacts/sonido/`.
- Dónde y cuánto se daña una pieza son tablas: `PATIO` (`src/dibujo/heridas.js`), `DELGADA` y `CHATA` (`src/dibujo/mellas.js`) y una por familia (`src/dibujo/familias/danos.js`).
- Un lugar es un `Acabado` (`src/dibujo/escenarios.js`): su suelo, bordo o vacío, fondo y utilería. Para verlo sin pasar por el menú, `/?escenario=carpinteria`, `cancha`, `azotea` o `patio`.
- «Quién es el otro» solo se contesta en `src/partida/rival.js`: nada de `1 - i` en reglas ni en manos. Los duelos se comparan con `test/duelos.json`.
- Un vecino es una `Ficha` (`src/dibujo/rivales/`) y sus muecas; quién sale en cada lugar está en `vecinos.js`. Cómo juega está en `src/partida/manas.js`: la ficha solo trae la clave. La tabla completa: `node tools/manas.js`.
- Un trompo de familia es `pintaDe(familia, modelo, nombre)` (`src/piezas/familias.js`) y se dibuja como cualquier pinta, después de esperar a `cargaFamilias()` (`src/dibujo/familias/familias.js`): su arte baja aparte. Para agregar un modelo: sus datos ahí y su `Dibujo` en `src/dibujo/familias/`. `npm run familias` los dibuja para compararlos; con `-- mide`, dice cuánto cuestan.
- El ícono se vuelve a dibujar con `npm run icono`. Si un service worker sale mal, `SIN_CONEXION = false` en `tools/build.js` y publicar: se retira solo (ADR 0028).
- El taller y la pintura son `src/interfaz/banco/`, y bajan aparte. Lo que hay en cada lugar sale de `src/piezas/banco.js`; qué se dice de una pieza, de `src/piezas/caracter.js`; cómo se compara con otra, de `src/piezas/comparar.js`; cómo se acomodan los colores, de `src/piezas/combina.js`. Para abrirlos enseñando algo: `ensena("cuerpo:g3")` o `ensena("turquesa")` del menú.
- El fierro de un vecino es un trazo en `src/dibujo/fierros.js`; dónde se quema y cuánto, en `src/dibujo/sellado.js`.
- Una foto de una pieza, un trompo o un vecino, para cualquier lienzo: `foto(lienzo, que)` (`src/dibujo/fotos.js`). Con `tuya`, la pieza sale con tu pintura y a la escala de las demás.
- Cada pantalla del menú es página (`src/interfaz/pantallas/`), con su estilo en `src/interfaz/*.css`. Lo que enseña sale de `src/partida/cuadra.js`; cómo se lee, de `src/interfaz/dichos.js`; qué dice cada vecino, de `src/interfaz/voces.js`, y nunca explica el juego (ADR 0045); a dónde se va, de `src/rumbo.js` (ADR 0041).
- Un trompo único son sus piezas en `src/piezas/unicas.js`, que no entran al catálogo ni al taller, y de quién es en `src/piezas/unicos.js`; su dibujo es un modelo de familia. Para medirlo: `PASO=2 node tools/campana.js`.
- La campaña son datos: `CAMPANAS` (`src/piezas/campanas.js`); con qué se pinta un trompo, `OPCIONES` (`src/piezas/pintado.js`). Lo que se agregue a lo guardado sube la versión (ADR 0039).
- Lo que se lee en la pelea se cuenta con el `dt` del juego, no con la hora: en un aparato lento, lo demás también va lento (`src/interfaz/aviso.js`). Lo que sale de golpe se sube antes a la tarjeta de video, en `src/dibujo/carga.js`.
- Este archivo se actualiza reemplazando lo que dejó de ser cierto.
