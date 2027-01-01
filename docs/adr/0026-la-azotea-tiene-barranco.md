# ADR 0026 · La azotea tiene barranco

Estado: aceptada (2026-12-31)

## Contexto

El dueño decidió que en los lugares con barranco caerse pierde la ronda (ADR 0007). Es el primer lugar que cambia la pelea: debe dar ganas de empujar y miedo de acercarse a la orilla, sin que la ronda se decida por el jalón de salida.

Con el piso de siempre y sin bordo no servía: 97 % de las rondas entre expertos acababan en caída, 45 % sin que nadie hubiera usado una habilidad. Y la posición no contaba: una embestida a fondo tiraba al distraído 93 % de las veces, estuviera donde estuviera.

## Decisión

- **El relieve es un dato** (`src/fisica/relieve.js`): curva, bordo, filo y franja. El mundo lo recibe y la física nunca pregunta en qué lugar se juega. Si no se da, es el de siempre y sale idéntico, paso por paso. Los montones de la Carpintería entraron por aquí (ADR 0033).
- **La azotea es una losa rodeada de vacío**, a 25 cm del centro (el bordo está a 28). Su curva es más honda, de 77 cm de radio en vez de 100: los regresa al centro.
- **La orilla frena.** Los últimos 7 cm son grava suelta que quita rapidez a quien la cruza rodando. Es lo que hace que cuente la posición, y además se ve: empieza donde se pinta.
- **Se cae de verdad.** El filo y el canto tocan a las tres bolas del trompo. La punta se sale primero y la panza todavía puede detenerse en el filo.
- **Pierde quien cae, con su propio motivo** (`caida`), en cuanto su centro va fuera del filo y 1 cm debajo de él; no espera a que el otro lance. Asomarse y regresar no cuesta. Si caen los dos, pierde el primero; en el mismo paso, el que va más abajo, y si van igual, el que gira menos.
- **Las manos miden la orilla** (`src/partida/orilla.js`) con lo que se ve: su lugar, su rumbo y su inclinación. Bajan la potencia si al fallar se irían, no embisten en el aire, no pican donde seguirían de largo, y se la juegan a fondo con quien esté orillado. Cada nivel se equivoca distinto al calcular.
- **Se avisa.** Antes de lanzar, una pista dice que no hay bordo. Quien llega al filo levanta un «¡Aguas!», y si es el del vecino se le ve en la cara: se apura, y hasta que llega abajo se resigna. La marca de tu tiro y de tu picada nunca sale de la losa, y se vuelve un tache rojo si tu dedo está en el vacío o si de ahí te seguirías de largo.
- **La caída se ve completa:** la cámara se asoma sin bajar con él, y más desde arriba mientras más atrás se fue, para que la losa no lo tape. Con menos movimiento la cámara se queda quieta. Suena el aire y, abajo, un golpe en lámina. La caja dice «Se fue pa’ abajo».
- **Un lugar dice si tiene barranco** en `src/piezas/escenarios.js`, con una frase corta. La reta la cuelga de la solapa al escogerlo, y el lector de pantalla la dice con el lugar. Su estampa es la losa en alto, sin bordo.

## Consecuencias

Entre manos iguales, 2500 rondas en los controles y 1500 en lo demás:

| | Meta | Hoy |
|---|---|---|
| Rondas de expertos que acaban en caída | 25–45 % | 29.0 % |
| Rondas de aprendices que acaban en caída | 25–45 % | 39.6 % |
| Caídas sin que nadie usara una habilidad | < 10 % | 1.7 % |
| Embestir a fondo al que está en la orilla lo tira | más que al centro | 94.1 % |
| Embestir a fondo con los dos al centro lo tira | | 10.9 % |
| Fallar a fondo desde el centro te tira | | 39.6 % |
| Gana quien abre | 45–55 % | 49.6 % |

- **Jalar con madre es mucho más peligroso aquí.** Si los dos lo hacen siempre, 62 % de las rondas de expertos y 84 % de las de aprendices acaban en caída, y estas duran 3 s. Con un buen jalón son 14 y 34 %. La causa es que «con madre» pega más fuerte al embestir (ADR 0016), y ese número es del dueño.
- **Los novatos casi nunca se caen** (1.3 %), porque no usan habilidades. Contra uno, el barranco lo pone la persona.
- Ningún número de la embestida, plantarse, la picada ni el jalón se movió. El ADR 0022 decía que un lugar no toca el juego: ahora lo toca solo por su relieve.

## Verificación

`test/barranco.test.js`: sin relieve sale idéntico a antes, volcarse, asomarse y regresar, empates, que toda ronda acabe, el final completo y las manos. El recorrido `test/e2e/barranco.js` revisa el aviso en La reta, ve una caída y juega la ronda siguiente. El bloque `barranco` de `npm run balance` cuida la tabla; completa, por nivel y zona, `node tools/barranco.js`.
