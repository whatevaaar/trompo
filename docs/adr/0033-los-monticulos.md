# ADR 0033 · Los montones de la Carpintería

Estado: aceptada (2027-01-01)

## Contexto

La Carpintería solo se veía distinta. Es el segundo lugar cuyo relieve cambia la pelea, después de la Azotea (ADR 0026): ahí importa la orilla; aquí debe importar el camino. Sin trampas: nadie pierde la ronda por tocarlo y se lee antes de lanzar.

## Decisión

- **Tres montones de aserrín en triángulo**, a 13 cm del centro: uno al fondo y dos enfrente. Miden 5.5 cm de radio y 0.8 cm de alto. Son fijos, iguales cada partida, para que se aprendan. El centro queda libre y el bordo se queda.
- **Son otro dato de `Relieve`** (`montones`, en `src/fisica/relieve.js`). La física no sabe en qué lugar está. El perfil es `alto · (1 − (q/radio)²)²`: ni la altura ni la pendiente dan brincos. Sin montones, todo sale idéntico, ronda por ronda.
- **Ninguna regla ni número por estar en un montón.** Todo sale de la altura y la pendiente: la subida frena, la bajada no, la falda desvía y la cima suelta a quien se queda arriba, aunque se plante.
- **Las manos leen el camino** (`src/partida/lomas.js`): si entre ellas y el otro hay subida, embisten cuatro veces menos; si lo tienen cuesta abajo, el doble. Solo donde hay montones. Don Clavo no lleva nada especial.
- **Se dibujan en su propia malla**, más fina que el piso y a la altura que pisa la física. La luz los ve más parados de lo que están, porque a esa altura, desde arriba, parecían mancha; el contorno engorda del lado de la sombra. La diana, las estacas, los surcos y el polvo siguen el relieve, y la caja del remate y la pieza ganada (ADR 0034) se asientan sobre lo más alto que les quede debajo.
- **Se avisa en La reta:** «Con montones: la subida frena». No hay pista en la partida (ADR 0019): se ven antes de lanzar y tocarlos no cuesta la ronda. En el menú no salen: ahí va la caja.

## Consecuencias

Una embestida a fondo entre dos expertos a 10 o 12 cm, 250 veces por fila, en el mismo sitio con montón y sin él:

| | Golpe | Gana quien embiste | Sin montón |
|---|---|---|---|
| Hacia la cima | −15 % | 75 % | 87 % |
| Cruzando la cima | −3 % | 81 % | 90 % |
| Desde la cima | +1 % | 69 % | 63 % |
| Desde la falda | −1 % | 73 % | 64 % |

Rondas completas con la mano experta, 1500 por cifra, contra el ruedo liso:

| | Meta | Hoy | Liso |
|---|---|---|---|
| Rondas en que alguno pisa un montón | que se usen | 98.9 % | |
| Parte de la ronda con alguno arriba | | 24 % | |
| Experto contra novato | 75–90 % | 89.1 % | 84.9 % |
| Gana quien abre | 45–55 % | 51.0 % | 54.5 % |
| Duración, mediana | 8–15 s | 10.7 s | 10.6 s |
| Encuentros por ronda | 3 o más | 4.4 | 3.6 |
| Don Clavo contra la mano experta | 35–60 % | 37.3 % | 42.5 % |
| Quien sabe picarle a Don Clavo | vencible | 77.0 % | 76.7 % |
| Mejor armado (clavo, alto, domo) | 40–60 % | 55.2 % | |
| Peor armado (chata, ancho, corona) | 40–60 % | 46.8 % | |

- **La bajada casi no pega más fuerte:** 0.8 cm dan muy poca rapidez. Lo que da es ventaja al que embiste.
- **Experto contra novato queda en el filo.** Se encuentran más y el novato no contesta. No es el tamaño: de 0.6 a 0.8 cm de alto, con 5 a 6 cm de radio y a 12, 13 o 14 cm del centro, da entre 88.6 y 91 %.
- **Don Clavo gana menos en su casa:** plantado en una falda se resbala. No se le ayudó: que nadie viva arriba es la idea.
- **La compuerta solo cuida a los dos armados extremos.** Se buscaron entre los 27 con 520 rondas cada uno (de 43.3 a 57.5 %). Si cambian la física o las piezas, se vuelven a buscar con `node tools/monticulos.js campo`.

## Alternativas descartadas

- **De 1 cm o más:** la subida quita más, pero el experto le ganaba al novato de 91 a 93 %.
- **De 0.6 cm:** pelea parecido y se nota menos.
- **Que Don Clavo no se plante en una falda:** sería una regla para él. En la pelea no hizo falta.

## Verificación

`test/monticulos.test.js`: sin brincos, sin regalar energía, la subida, la bajada, la falda, la cima con los 27 armados, la picada y la lectura del camino. Que sin montones nada cambie lo cuidan las rondas guardadas de `test/barranco.test.js` y `test/manas.test.js`. El recorrido `test/e2e/monticulos.js` y el bloque `monticulos` de `npm run balance`. La comparación con el ruedo liso: `node tools/monticulos.js`.
