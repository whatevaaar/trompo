# ADR 0015 · El bordo

Estado: aceptada (2026-12-30)

## Contexto

Un trompo golpeado se iba lejos, giraba solo y ya nadie lo alcanzaba. Aventar al rival no llevaba a nada.

## Decisión

- **Una guarnición de banqueta** rodea la tierra, a 28 cm del centro. Rebota, roza y ladea a quien se estrella.
- **Más fuerte, más se nota.** Rodar hasta ella no cuesta; desde 40 cm/s ladea en proporción al golpe. Quien falla una embestida también se la encuentra.
- **Salirse del círculo sigue sin eliminar** (ADR 0007): entre la cal y el bordo el piso es rugoso y gasta más giro.
- **La hondonada es más honda:** 100 cm de radio de curvatura en vez de 150. Los devuelve al centro y ahí se vuelven a encontrar. Fuera del bordo el piso es plano.
- La cara de adentro de la guarnición está donde choca la física: el dibujo lee `BORDO.radio`. Es amarilla y papel, con tinta y sombra, como pide la guía de estilo.

La azotea no lleva bordo: tiene barranco (ADR 0026).

Los números viven en `BORDO` y `PISO` (`src/fisica/relieve.js`).

## Consecuencias

- Para la física el bordo no tiene altura: nada pasa por encima. El dibujo mide 2.5 cm, lo que alcanza la panza.
- Con la hondonada más honda, quien abre se queda en el centro y el segundo tiro le caía encima: ganaba 35 % de las rondas. El tiro ahora sale de más abajo y vuela 0.65 s en vez de 0.4: llega más despacio, se ve todo el camino y abrir vuelve a ser parejo.
- Hay menos picotazos y las piezas rajadas pesaban poco. Cuerpo y cabeza se marcan con golpes más leves (`AGUANTE`, en `src/partida/dano.js`). La picada (ADR 0018) es la que más raja.
- De cerca, la guarnición tapa la punta de un trompo pegado a la orilla de abajo.
- La cámara se aleja un poco más para que se vea.

## Verificación

`test/fisica.test.js`: detiene, rebota, ladea según el golpe y nada se sale. `test/partida.test.js`: estrellar al rival le cuesta más giro que pegarle igual en el centro.
