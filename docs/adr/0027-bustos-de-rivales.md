# ADR 0027 · Un busto articulado por rival

Estado: propuesta

## Contexto

Los vecinos necesitan siluetas y gestos propios. Repetir cámara, materiales, mallas y tiempos por rival haría difícil afinar la presentación en teléfono.

## Decisión

Una ficha describe la apariencia. El constructor común monta los pivotes y usa la misma talla, tinta y contorno que los objetos del patio. Las piezas inmóviles de cada segmento se combinan antes de dibujar. La vista conserva sólo al rival activo y libera su geometría y materiales al cambiarlo.

La partida proporciona el resultado y el tiempo. El retrato no decide la mano simulada, el armado, el lanzamiento ni los premios. La cámara de retrato usa el contexto del juego y queda fuera de la simulación.

## Verificación

`test/busto.test.js` recorre los estados, comprueba que no se reconstruyen mallas al animar y verifica la liberación. Revisar también el tamaño del retrato junto al marcador en una pantalla angosta y con movimiento reducido.
