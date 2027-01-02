# ADR 0047 · Pelear se premia

Estado: aceptada (2027-01-02)

## Contexto

El dueño jugó la campaña completa y dijo: es demasiado fácil, se ganan partidas sin hacer nada, la picada es puro riesgo, de una picada no hay cómo salvarse y casi todos los vecinos se sienten igual de ausentes. Solo La Seño se siente agresiva. Además, avisar que el cuerpo alto sale volando en la Azotea castiga a quien lo trae.

Medido, tenía razón. Una mano que jala bien y no hace nada más ganaba 93 % de las partidas contra Don Clavo, 83 % contra El Cuete, 93 % contra Doña Aguja y 53 % contra La Seño. En la Azotea ganaba 68 %, y la mano experta que sí pelea, 33 %.

## Decisión

### Embestir bien roba giro

- **Quien pega gana giro y el otro lo pierde,** según lo fuerte del golpe: hasta 12 y 8 % de un buen jalón. Nadie pasa así de lo que da un buen jalón. Quien alcanza a plantarse recupera el suyo y se lo quita al otro.
- **Fallar cuesta menos inclinación** (0.08 rad en vez de 0.11). Encadenar embestidas sigue perdiendo 4 de cada 5.

### La picada

- **Atinarle siempre deja marca,** da 20 % de un buen jalón **y te la regresa.** Fallar quita 13 % del giro en vez de 20, y ahí se acabó la de esa ronda. Reemplaza el «una vez por ronda» del ADR 0018.
- **Te quitas con un latigazo.** Si va a caerte, sale en 0.08 s en vez de 0.18, no ladea y no cuenta como fallar. Reaccionando en menos de medio segundo se libra casi siempre.
- **O la contestas con la tuya,** si la traes: el botón se pone dorado y con un toque basta; arrastrarla también sirve. El otro sale botado y ladeado como quien topa con un plantado, a ti no te pasa nada y te la regresan. Es la idea del parry del dueño. Si la que venía no te da, gastaste la tuya.

### Donde no hay bordo

- **El peso no cuenta al embestir ni al chocar** (`lastre`): los tres cuerpos salen a la misma rapidez y salen volando igual. Con bordo no cambia nada (ADR 0037).
- **Quien embiste y todavía no le pega a nadie se agarra de la grava.** Antes, atacar en la Azotea era la forma más fácil de perder.

### Los vecinos

- **Desde Don Clavo juegan de aprendices y no de novatos.** Chícharo sigue de novato.
- **Cada quien hace más lo suyo:** Chícharo embiste mucho y mal, en vez de mirar; El Cuete no para; Don Clavo espera plantado pero también va por ti; Doña Aguja ya no guarda tanto la picada; Paloma embiste más seguido; La Seño contesta picadas.
- Nadie contesta antes que la mano experta ni toca el tino: eso sigue igual (ADR 0029).

Los números viven en `EMBESTIDA`, `PICADA`, `CHOCA` y `MANAS`, todos en `src/partida/`.

## Consecuencias

Partidas de la campaña, con lo ganado hasta ese paso. «Antes» son 40 por cifra (error de 8 puntos) y «ahora», 50 (error de 7):

| Paso | Jala bien y no hace nada: antes | ahora | Mano experta: antes | ahora |
|---|---|---|---|---|
| 1 Chícharo | 100 % | 80 % | 100 % | 94 % |
| 2 Don Clavo | 93 % | 44 % | 85 % | 72 % |
| 3 El Cuete | 83 % | 10 % | 95 % | 78 % |
| 4 Paloma | 68 % | 32 % | 33 % | 44 % |
| 5 Don Clavo y Paloma | 65 % | 12 % | 93 % | 74 % |
| 6 Doña Aguja | 93 % | 44 % | 93 % | 94 % |
| 7 Chispa | 57 % | 24 % | 78 % | 74 % |
| 8 Chispa y La Seño | 73 % | 10 % | 95 % | 76 % |
| 9 La Seño | 53 % | 44 % | 68 % | 60 % |

- **La misma mano de aprendiz gana 26 puntos más si pelea que si no hace nada,** en promedio de los pasos 2 a 9 (100 partidas por paso).
- **Entre expertos, quien pica gana lo mismo que quien no** (50 %). Atinar una gana la ronda 9 de cada 10 veces, pero a quien sabe quitarse casi nunca le cae. Se quiere así: la picada es para agarrar al otro en otra cosa.
- **En la bolita esconderse bajó** de 29 a 24 %.
- **En la Azotea los cuerpos ganan parecido,** pero el alto todavía se cae más que el ancho: 22 contra 10 % con la bola, porque se ladea más fácil. La punta chata es la que más se cae (de 27 a 41 %).
- **La mano que no hace nada pierde más en todos lados:** contra la experta, 91 % de las rondas, y en la bolita del nivel más tranquilo gana 1 de cada 10.
- **Saberle la maña a Paloma ya casi no ayuda** (3 puntos): se le gana peleando.

## Rangos que cambiaron

En la compuerta (ADR 0009), con su cifra en `tools/balance-controles.json`:

- **Por decisión:** experto y aprendiz contra novato (el novato no hace nada), embestir a un distraído, apretar al azar contra no hacer nada, lo que gana La Seño, el tope de la bienvenida y la mano sin maña de novata en la bolita.
- **Porque se acomodó otra cosa:** lo que gana Don Clavo, su contra y la de Paloma, lo que gana picar, jalar con madre y picarle a quien se quita.
- **Rasgos nuevos:** a Chícharo se le reconoce por cuánto embiste, y a Doña Aguja, por cuánto pica.
- **Quien abre** ahora se mide turnando el lado: en `tools/juega.js` el lado 1 ve antes los avisos, y con las respuestas nuevas eso ya pesaba.

## Alternativas descartadas

- **Cobrarle al que no hace nada:** castiga en vez de dar ganas.
- **Robar más giro** (14 y 8 %, con la picada de antes): con un golpe se decidía la ronda.
- **Contestar solo en el momento justo:** el aviso completo dura 0.72 s y tocar pronto se sentía como error del juego.

## Verificación

`test/agresion.test.js` cuida cada regla, y el recorrido `test/e2e/patio.js`, el botón dorado. El bloque `cuadra` de `npm run balance` falla si no hacer nada vuelve a ganar la campaña o si pelear deja de convenir.
