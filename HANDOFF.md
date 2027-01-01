# HANDOFF · Trompo

> La referencia viva: solo lo vigente. El porqué de cada decisión está en `docs/adr/`.

## Estado (1 ene 2027)

Patio de pruebas jugable contra una mano simulada: física 3D con bordo, jalón en tres zonas, embestida, plantarse y picada, que se contestan entre sí (ADR 0017 y 0018), desgaste dentro de la partida, 27 armados y pinta por semilla, con el estilo «Patio dibujado» (ADR 0011) y una sola paleta, «Lotería» (ADR 0024). Los gestos se enseñan con pistas mientras juegas (ADR 0019). Tu trompo tiene el nombre que le pongas y se guarda en el aparato (ADR 0013). El menú es una caja de cerillos 3D: la funda corre a un lado para armar tu trompo y al otro para la reta, y raspar el cerillo es jugar (ADR 0025). Junto a ella está la caja de Tesoros: tu trompo y siete muestras, que se tocan para mirarlos de cerca y se arrastran para acomodarlos; se cierra bajando la tapa (ADR 0021). Se juega en el Patio, la Carpintería, la Cancha o la Azotea: se escoge por su estampa en la caja (ADR 0022). El Patio y la Cancha solo cambian el aspecto; la Carpintería tiene montones de aserrín que frenan la subida y desvían (ADR 0033), y la Azotea no tiene bordo y caerse pierde la ronda (ADR 0026). Suena: cada trompo raspa la tierra según su giro y toca madera cuando se tambalea, los golpes y las jugadas tienen su voz, y se silencia en el menú o en la pausa. El daño se ve en el trompo: cada pieza se marca, se raja y se parte con grietas de tinta (ADR 0030). Enfrente está un vecino: siete, repartidos por lugar, que se presentan en su estampa, le hacen gestos a la pelea y cada uno juega a su modo, con su propio trompo (ADR 0027 y 0029). La ronda acaba en cámara lenta y con una caja de cerillos que prende si ganaste (ADR 0023). Se instala desde la página como app, en pantalla completa y sin internet, y se actualiza sola (ADR 0028). Las piezas ganadas se ven, se ponen y se reparan en el cajón de Tu trompo, con la pintura y el daño del trompo del que salieron (ADR 0032). La primera vez que le ganas a cada vecino te regala una pieza, y con una puesta ya se juega de a devis: él pide una tuya, tú una suya, y el daño se queda; si cierras, sigues de la última ronda acabada (ADR 0031 y 0034). Hay tres familias nuevas con un modelo cada una, La Báscula, El Candado y Canica 7, dibujadas pero todavía fuera del juego (ADR 0040). Con esa primera pieza sale también «La bolita»: tú contra dos vecinos, a tres puntos, en todos los lugares menos la Azotea (ADR 0035 y 0036).

**Listo, sin pantalla ni conexión:** la campaña «La cuadra», sus estampas y revanchas, la partida rápida, varios trompos, la pinta por campos y el guardado v2 (ADR 0038 y 0039). Nada de eso cambia todavía lo que se ve ni lo que se guarda: en el juego siguen mandando la ficha y la colección.

## Visión

- **Piso:** cualquiera echa a andar un trompo. **Techo:** picar, golpear sin perder giro, montarse en otro.
- La física 3D es la esencia: lo interesante sale de ella y no de reglas.
- Tu trompo se siente tuyo y se ve distinto a otro con las mismas piezas.
- Vertical y para teléfono. Web en Vercel para ir rápido; después, app con hápticos nativos.

## Qué sigue

1. **Que la ronda se pelee:** ya están la embestida, plantarse y la picada. Falta probarlas con dedos reales y afinar cuánto tiempo da para contestar.
2. **Que se sienta:** ya hay sonido, remate y grietas. Falta escucharlos, verlos y afinarlos en teléfonos.
3. **Relieve de los escenarios:** ya están el barranco de la Azotea y los montones de la Carpintería. Falta sentirlos con dedos reales.
4. **Rivales con maña:** ya la tienen (ADR 0029). Falta probarlos con dedos reales y el tercer lado del triángulo de estilos: un andariego que le gane al picador esquivando (ADR 0009).
5. **Prueba con cinco personas ajenas**, en su teléfono. Si no piden otra partida, se vuelve al 1.
6. **La bolita, tres todos contra todos:** ya se juega completa (ADR 0035 y 0036). Falta probarla con dedos reales.
7. **Personalización a fondo:** de a devis ya se juega completo (ADR 0034). Faltan los materiales y dibujar las familias (ADR 0040): ya se guardan (ADR 0039); falta que una pieza suelta se vea con su arte.
8. **Campaña:** faltan sus pantallas y conectar el guardado v2, las dos cosas en la misma entrega (abajo, «Conectar la campaña»).
9. **App.**

### Conectar la campaña

Mudar el guardado sin pantallas dejaría a alguien a medio camino: va todo junto.

- **`src/main.js`:** en lugar de `recuerda()` y `tuTrompo`, abrir `archivo(semilla())` (`src/interfaz/archivo.js`) una sola vez, antes de que algo escriba. Si `guardaMio` corre primero, quien empieza parecería alguien que ya jugaba. Dejar de escribir `trompo.mio`, `trompo.coleccion` y `trompo.tesoros.1`.
- **`src/interfaz/armario.js` y `mio.js`:** lo tuyo sale de `archivo().juego()` y cada cambio pasa por `haz`, con las acciones de `src/piezas/juego.js`.
- **`src/reta.js` y `src/cobro.js`:** `empieza`, `sigue` y `termina` de `src/partida/campana.js`. `termina` ya dice qué enseñar; los trompos que llegan vienen en orden, cada uno con sus piezas. En la rápida, los vecinos de uno salen de `careo` y los de dos, de `PAREJAS`.
- **`src/bolita.js` y `contraria`:** pasarles `paraRivales(pinta)`, o un trompo turquesa o rosa se confunde con el del vecino.
- **`src/dibujo/tesoros.js` e `interfaz/caja.js`:** la caja trae ids («t1», «m3») y no números.
- **Al cambiar lo que se dibuja:** de `comoHoy` a `pintaDeTrompo` con `sellosDe` (`src/piezas/sello.js`). Esperar a `cargaFamilias()` si hay uno de familia especial; antes, se ve como uno de siempre.

## Pendientes

- La app instalada solo se ha probado en Chromium de escritorio. En iPhone falta todo: agregarla a inicio, la imagen de arranque, la hora sobre el cielo, las orillas y que se actualice. En Android falta el aviso de verdad y el «atrás» en pantalla completa.
- En iPhone, la app no comparte lo guardado con Safari: se empieza con otro trompo. El ADR 0028 propone cómo traérselo.
- Protección de `main` en GitHub.
- El estilo corre a 60 cuadros en computadora; falta medirlo en un teléfono de gama media, también al cambiar de lugar.
- El menú solo se ha probado con dedo simulado y en Chromium: faltan iPhone, un lector de pantalla y cuánto hay que jalar la funda (`CORRE`, en `src/dibujo/cerillera/cerillera.js`).
- «Tierra», el raspado de los trompos, se escogió de oído con clavo contra bola; la punta chata y el cuerpo ancho nadie los ha oído.
- Falta oír el resto en iPhone y Android: volumen, si cansa, y que regrese después de una llamada.
- Los vecinos nadie los ha visto en un teléfono: falta saber si sus gestos se notan sin distraer y si la presentación cansa (`TIEMPO`, en `src/dibujo/rivales/careo.js`).
- Las mañas solo las han jugado manos simuladas: falta saber si se reconocen sin ver el nombre.
- Dos defectos que se dejaron porque arreglarlos mueve las cifras del balance: `adivina` (`src/partida/manos.js`) le cambia un poco la velocidad vertical al rival al calcular a dónde va, y en `tools/juega.js` el lado 1 ve los avisos del otro 0.1 s antes. `tools/manas.js` alterna los lados por eso.
- Las grietas nadie las ha visto en un teléfono: falta saber si la punta dañada se entiende y cuánto tarda en armarlas al empezar.
- Lo ganado en Tu trompo nadie lo ha visto en un teléfono: falta saber si se entiende que la hilera corre, si se distingue de jalar la funda y si las letras chicas se leen.
- De a devis nadie lo ha jugado en un teléfono: falta saber si el trato se entiende sin explicarlo, si perder una pieza pica sin enojar y si la economía alcanza para reparar.
- El gesto solo se ha probado con mouse simulado: sus umbrales (`GESTO` y `LATIGO`, en `src/entrada/gesto.js`) piden dedos reales. Sobre todo, dónde empieza «con madre» y qué tan rápido hay que ir para despegarse estando plantado (`ultimo`).
- El barranco solo lo han jugado manos simuladas. Falta sentirlo en un teléfono: si la orilla da miedo, si la cámara de la caída marea y si «con madre» ahí es demasiado (ADR 0026).
- Los montones solo los han jugado manos simuladas: falta saber si en un teléfono se ven como bultos y si la subida se siente (ADR 0033).
- En la bolita esconderse ya no paga (29 %, con tope de 30), salvo en la Azotea, donde por eso no se ofrece. Las parejas de vecinos por lugar están en `src/partida/parejas.js` y qué metas se movieron, en el ADR 0035.
- La bolita nadie la ha jugado en un teléfono: falta saber si con tres se entiende quién ataca a quién, si la flechita basta para hallar el tuyo, si los cerillos se leen y cómo corre con tres en gama media (ADR 0036).
- Las familias nuevas se han visto en hojas de dibujo (`npm run familias`) y en una partida de prueba en computadora: falta verlas en un teléfono y preguntar cuál se llevarían.
- Los niveles de la campaña se midieron con manos simuladas y la física está cambiando: al terminar, `node tools/campana.js` y ajustar `nivel` en `src/piezas/campanas.js` (ADR 0038).
- El guardado v2 solo se ha probado en Node, con un almacén simulado: falta en Safari y en modo privado.
- Los nombres de piezas y acciones son provisionales.

## Cómo se trabaja

- Ningún color se escribe fuera de `src/piezas/tintas.js`; lo revisa `npm run check:repo` (ADR 0024). Los oficios de cada tinta ya están, pero el menú todavía no los usa todos.
- Una rama y un PR por fase, y se integra solo en verde (ADR 0003). En borrador el CI solo corre lo barato: márcalo como listo y espera la corrida completa.
- Cada función trae sus pruebas. Al tocar física, piezas, acciones o manos, corre `npm run balance`.
- El tuning vive en tablas con nombre: `PISO`, `BORDO`, `BARRANCO` y `LOMA` (`src/fisica/relieve.js`), `CHOQUE` (`src/fisica/mundo.js`), `ORILLA` (`src/partida/orilla.js`), `CAMINO` (`src/partida/lomas.js`), `CUERDA` y `JALON` (`src/partida/lanzar.js`), `EMBESTIDA` (`src/partida/embestida.js`), `PLANTARSE` (`src/partida/plantarse.js`), `PICADA` (`src/partida/picada.js`), `AGUANTE` (`src/partida/dano.js`), `MANAS` (`src/partida/manas.js`), `ESTILO` (`src/partida/estilo.js`), `ATIENDE` y `CALMA` (`src/partida/atiende.js`), `FUERA` (`src/partida/fuera.js`), `PUNTOS` (`src/partida/puntos.js`), `PAREJAS` (`src/partida/parejas.js`), `APURA` (`src/pelea.js`), `TIEMPO` del premio (`src/cobro.js`), `PRECIO` (`src/partida/taller.js`), `LIMITE` (`src/piezas/coleccion.js`) y el catálogo (`src/piezas/catalogo.js`).
- Para cambiar un sonido, edita su receta (`src/efectos/recetas.js`) y corre `npm run sonido`: lo mide y deja los WAV en `artifacts/sonido/`.
- Un lugar es un `Acabado` (`src/dibujo/escenarios.js`): su suelo, bordo o vacío, fondo y utilería. Para verlo sin pasar por el menú, `/?escenario=carpinteria`, `cancha`, `azotea` o `patio`.
- «Quién es el otro» solo se contesta en `src/partida/rival.js`: nada de `1 - i` en reglas ni en manos. Los duelos se comparan con `test/duelos.json`.
- Un vecino es una `Ficha` (`src/dibujo/rivales/`) y sus muecas; quién sale en cada lugar está en `vecinos.js`. Cómo juega está en `src/partida/manas.js`: la ficha solo trae la clave. La tabla completa: `node tools/manas.js`.
- Un trompo de familia es `pintaDe(familia, modelo, nombre)` (`src/piezas/familias.js`) y se dibuja como cualquier pinta, después de esperar a `cargaFamilias()` (`src/dibujo/familias/familias.js`): su arte baja aparte. Para agregar un modelo: sus datos ahí y su `Dibujo` en `src/dibujo/familias/`. `npm run familias` los dibuja para compararlos; con `-- mide`, dice cuánto cuestan.
- El ícono se vuelve a dibujar con `npm run icono`. Si un service worker sale mal, `SIN_CONEXION = false` en `tools/build.js` y publicar: se retira solo (ADR 0028).
- La campaña son datos: `CAMPANAS` (`src/piezas/campanas.js`); con qué se pinta un trompo, `OPCIONES` (`src/piezas/pintado.js`). Lo que se agregue a lo guardado sube la versión (ADR 0039).
- Lo que se lee en la pelea se cuenta con el `dt` del juego, no con la hora: en un aparato lento, lo demás también va lento (`src/interfaz/aviso.js`). Lo que sale de golpe se sube antes a la tarjeta de video, en `cajon()` de `src/dibujo/escena.js`.
- Este archivo se actualiza reemplazando lo que dejó de ser cierto.
