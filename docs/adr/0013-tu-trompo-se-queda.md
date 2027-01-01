# ADR 0013 · Tu trompo se queda

Estado: aceptada (2026-12-30). El ADR 0039 reemplaza la ficha y que la pinta salga de su semilla.

## Contexto

Al recargar salía otro trompo. Con nombre y pintura propios, perderlo contradice la idea de que se sienta tuyo.

## Decisión

- Se guarda una **ficha** en el aparato: semilla de la pinta, nombre, mano, rival y lugar. Las piezas que traes las dice la colección (ADR 0032); lo que una ficha de antes traía pasa a ella. Nada sale del teléfono y no hay cuenta.
- El nombre lo pones tú, hasta 12 letras, y se rotula en el trompo. Sin nombre propio, lleva el de su pinta. «Otra pinta» cambia el dibujo y conserva tu nombre.
- La ficha lleva versión. Lo que no se entiende se ignora y se empieza de nuevo; una pieza retirada se cambia por la de entrada.
- La pinta sale de su semilla: **cambiar las listas de `src/piezas/pinta.js` (orden o cantidad) le cambia la cara a los trompos guardados.** Mientras sea un patio de pruebas se acepta. Antes de que haya colección hay que guardar la pinta completa.

## Consecuencias

Borrar los datos del navegador borra el trompo. Moverlo entre aparatos pide cuentas, y eso llega con la app.

## Verificación

`test/ficha.test.js` y el recorrido `test/e2e/patio.js`, que le pone nombre, recarga y lo encuentra.
