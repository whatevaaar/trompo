# ADR 0034 · De a devis

Estado: aceptada (2026-12-31)

## Contexto

La colección tenía reglas y guardado (ADR 0031) y se veía en Tu trompo (ADR 0032), pero la pelea no la usaba: nadie podía ganar ni perder una pieza. Aquí se cierra el círculo: jugar da piezas, apostarlas tiene riesgo y el daño se queda.

## Decisión

### Escoger

- **La reta trae un grupo más:** «De a mentís», el inicial, y «De a devis». Son dos cartones colgados de la solapa. Mientras no hayas ganado nada, no existen; después se quedan, aunque pierdas todo.
- **Si no se puede, el cartón dice por qué:** «Ponte una pieza ganada»; «Gana una de a mentís», si ya no te queda ninguna que sirva; o «Primero haz lugar en tu caja». Cuando deja de poderse, la opción regresa sola a «De a mentís»: nunca se apuesta por una elección vieja.
- **Si el aparato no guarda, o lo guardado es de una versión futura, no se ofrece.** Tampoco llegan regalos: una pieza que se pierde al recargar sería peor que ninguna.

### El trato

- **Una hoja, después de la presentación y antes del primer tiro.** Dice qué pieza te pide y enseña las tres suyas. Nada viene escogido: hay que tocar una para que «¡Le entro!» se prenda. «Mejor no», Escape y «atrás» regresan al menú y no cuestan nada.
- **Cada vecino tiene su antojo.** A cada ejemplar le tiene unas ganas fijas, que salen del id del vecino y del número de la pieza; de las que traes puestas pide la que más quiere. Echarse para atrás y volver da la misma, y cambiar otra pieza tampoco lo distrae: solo quitarte esa, o ponerte una que quiera más. No se guarda nada, porque no hay nada que recordar. Reemplaza al azar del ADR 0031.

### El daño

- **De a devis** tus ganadas entran como están, se ve y cuenta; las iniciales, sanas. Él entra sano.
- **De a mentís** todo entra sano y nada se conserva. Si traes algo dañado, lo dicen el cartón («todo entra sano») y el primer renglón de la partida.

### Cobrar

- **Se guarda primero y se enseña después.** En cuanto se decide la partida, antes de la cámara lenta, se lee, se cobra y se guarda. Recargar en cualquier momento encuentra la reta entera o ya cobrada, nunca a medias.
- **Solo se cobra la reta que se jugó.** Se reconoce por sus datos y por `sigue`, que no se mueve mientras está pendiente: si otra pestaña la acabó, aquí ya no cuenta, aunque haya empezado otra igual.
- **Si no se pudo guardar al final,** no se enseña ningún premio: se dice, y la reta sigue pendiente.

### El premio

- **La pieza cae al ruedo** junto a la caja del remate, con su pintura y su daño, y abajo su frase: «Te llevas su punta», «Se llevó tu cuerpo rajado», «Chícharo te regala su cabeza», y dónde quedó. Cae con el último acorde de la victoria, bota, levanta chispas, suena y vibra. La que se llevan cae sin chispas y con otro sonido.
- **Si son dos, una tras otra:** primero lo apostado. Un toque adelanta. La última se queda mientras escoges qué sigue.
- **Es una fase de la partida, `premio`,** entre `acabo` y `fin`. Salir ahí ya no pregunta: no hay nada que perder.
- **La caja llena pregunta antes de seguir** cuál se va; la nueva es la primera y también se puede ir. Las puestas no salen. Escape no escoge. Si se recarga, vuelve a preguntar en el menú.
- **La primera pieza se señala una sola vez** en la portada, sobre «Tu trompo», y al abrirlo la hilera corre hasta ella.

### Cerrar a medias

- **La reta guarda también dónde se juega y a qué nivel** (`donde` y `nivel`). Sin el nivel se podría apostar contra un experto y volver contra un novato.
- **El menú lo dice:** «Te espera Don Clavo», y jugar lleva a esa. Mientras tanto, La reta enseña lo suyo y no se cambia; Tu trompo tampoco cambia piezas, ni repara, ni se repinta, y dice «Primero tu reta con Don Clavo». El nombre y la mano sí se pueden cambiar.
- **Salir ofrece «Al rato» o «Me rajo».** Rajarse se confirma aparte, con la pieza que se pierde, y cobra igual que perder: también se queda el daño.
- Si ese vecino o ese nivel ya no existen, la reta se deshace y cada quien se queda con lo suyo.

### Dónde vive

`src/reta.js` lleva el orden, de la lija al cobro; `src/cobro.js` enseña; `src/partida/premios.js` dice qué cambió. Las hojas son `src/interfaz/trato.js`, `llena.js` y `salida.js`. Las fotos de las piezas (`src/dibujo/fotos.js`) las toma el mismo contexto de WebGL en una esquina del lienzo, como el retrato (ADR 0027).

## Consecuencias

- Se puede aprender qué quiere cada vecino y no traerlo puesto. Es información, no trampa: esa pieza tampoco juega.
- Echarse para atrás pasa al siguiente vecino del lugar.
- Quien va perdiendo puede cerrar y empezar de 0 a 0 (ADR 0031). «Al rato» lo hace más fácil: se acepta mientras se juegue contra manos simuladas.
- Una pieza del premio y la de la foto son más grandes que en el trompo: en su tamaño, una punta no se vería.

## Verificación

`test/devis.test.js`: qué se enseña, cuándo se ofrece, que solo valga lo guardado, dónde cae la pieza y que la pelea cobre una vez con el daño de todas las rondas. `test/coleccion.test.js`: el antojo y lo que guarda la reta. El recorrido `test/e2e/devis.js`: la primera pieza de Chícharo, el trato, recargar a media reta y justo después de ganar, perder, rajarse, la caja llena y la versión futura.
