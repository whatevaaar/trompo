# ADR 0012 · Apuntar y jalar son dos gestos

Estado: aceptada (2026-12-30)

## Contexto

El ADR 0008 lanzaba con un solo trazo: subir apuntaba y bajar jalaba. Al jugarlo en un teléfono salió la falla: bajar significaba dos cosas, así que no se podía apuntar hacia abajo ni corregir la puntería. «A la mano» tenía el mismo defecto, porque solo contaba el punto más alto.

## Decisión

- **Apuntar:** el dedo arrastra una marca por el círculo, hacia donde sea y las veces que sea. La marca va arriba del dedo para que no la tape, y se queda donde la sueltas. Si no apuntas, cae al centro.
- **Jalar:** una argolla aparte. La rapidez decide el giro, en tres zonas (ADR 0016); el largo, la fuerza con la que cae. Esperar con la cuerda en la mano no cuesta. Regresar la argolla cancela. Hacia qué lado se jala decide para dónde gira (ADR 0043).
- **Picada** (ADR 0018): se apunta igual, con la marca siguiendo al dedo, desde su botón.
- Mantener y dar un latigazo se excluyen. Mantener vale desde que baja el dedo y el latigazo lo cancela (ADR 0017).
- Quien no jala a tiempo (7 s) sale igual, a su marca, con un jalón corto.

Reemplaza la parte «Lanzar» del ADR 0008.

## Verificación

`test/gesto.test.js` lee jalones. `test/e2e/patio.js` apunta hacia abajo sin que se lance y jala sin que se mueva la marca.
