# ADR 0028 · Trompo se instala desde la página

Estado: aceptada (2026-12-31).

## Contexto

En el teléfono, la barra del navegador le quita espacio a la caja de cerillos y se mete entre el dedo y el juego. Una app web instalada la quita sin pasar por una tienda. El riesgo es el de siempre: lo que se guarda para jugar sin internet puede dejar a alguien con una versión vieja. El dueño prueba cada cambio en vivo y las cinco personas de la prueba tienen que ver lo mismo.

## Decisión

### Qué se instala

- **El manifiesto lo escribe `tools/build.js`**, con los colores de `tintas.js`. Vertical, en pantalla completa y, donde no se pueda, `standalone`. `id` y `start_url` son `/` y no cambian: si cambiaran, quien ya la instaló se quedaría con otra app.
- **El ícono sale de `npm run icono`**: el mismo trompo torneado y los mismos rayos del menú. Va recortado a 64 tintas, que se ve igual y pesa la cuarta parte. Los PNG se versionan en `assets/icono/`.
- **Los íconos no cuentan en la primera descarga** (`bundle`, en `tools/repo-rules.json`): solo bajan si el navegador los pide. Tienen su propio tope, de 100 KB. El de la primera descarga sigue en 1 MB.
- **Nada blanco al abrir:** el azul de la carga va escrito en la página, antes del estilo. En iPhone además se le da una imagen de arranque del tamaño del aparato (`src/interfaz/estreno.js`).

### Que nadie se quede con una versión vieja

- **Todo lleva la huella de su contenido en el nombre**, menos `index.html`, `sw.js` y el manifiesto. Lo que lleva huella se guarda para siempre; esos tres se preguntan cada vez (`vercel.json`).
- **La página siempre se pide primero a la red.** Lo guardado sale solo si la red falla, contesta mal o tarda más de cinco segundos. Si entró lo guardado por lenta, la versión nueva llega por detrás.
- **Cada versión guarda lo suyo completo o no se guarda.** Al entrar, borra lo de las demás.
- **Se buscan versiones nuevas al abrir, al volver a la app y al llegar al menú.** Nunca a media partida.
- **La página se recarga sola, pero solo en Inicio**, sin preguntas abiertas. A media partida, la versión nueva puede quedar guardada, pero lo que se juega no cambia. Quien encadena «Otra vez» sigue en la suya hasta que regrese al menú.

### Cómo se retira un service worker descompuesto

1. En `tools/build.js`, `SIN_CONEXION = false`, y se publica.
2. `sw.js` pasa a ser `src/app/retiro.js`: toma el lugar del descompuesto, borra lo guardado y se quita. No recarga, por si hay una partida.
3. El navegador pide `sw.js` cada vez que alguien abre la página, y el descompuesto no se puede meter en esa petición. Por eso basta con abrirla una vez; desde la siguiente, todo viene de la red.
4. No se borra `sw.js` del sitio: un 404 no retira al que ya está instalado.

Mientras tanto se puede seguir publicando con `false`: se juega igual, pero con internet. Al volver a `true`, regresa. `npm run dev` siempre sirve el retiro, para que en local no se guarde nada.

### La invitación

Un papelito pegado con cinta, solo al terminar una partida y una sola vez, se conteste o no. En Android abre el aviso del navegador. En iPhone, que no tiene aviso, dice los pasos. No sale si ya está instalada, sin internet o si el navegador no ofrece instalar. No quita el foco de «Otra vez».

### El botón «atrás»

No cambia: es el del camino (ADR 0025). A media partida pregunta y en Inicio no queda nada atrás, así que el sistema cierra la app.

## Consecuencias

- **En iPhone, la app instalada no comparte lo guardado con Safari.** Quien la instala empieza con otro trompo, otro acomodo de Tesoros y las pistas desde cero. En Android sí se comparte. Hoy se pierde poco, porque la invitación sale al terminar la primera partida.
- **Propuesta, sin construir:** cuando haya algo que duela perder, un «Tráete tu trompo». Safari da una clave corta con la ficha (`src/piezas/ficha.js`) y la app la recibe al abrir por primera vez. No pide cuenta ni servidor. Si llega la colección (ADR 0007), una clave se puede copiar y regalaría piezas: ahí ya hace falta un servidor.
- Safari puede borrar lo guardado de una página que no se visita en siete días; lo de la app instalada, no.
- Quien ya la instaló no ve cambios de nombre ni de ícono hasta que su sistema los revise, que puede tardar días. El juego sí se actualiza siempre.
- La barra de estado del iPhone va transparente: la caja ocupa toda la pantalla y la hora se lee sobre el cielo.

## Verificación

`test/app.test.js` prueba qué se pide a la red y qué sale de lo guardado, cuándo se invita y los encabezados de `vercel.json`. El recorrido `test/e2e/instalable.js` corta la red, recarga y juega; publica dos versiones nuevas, una a media partida; retira el service worker; y revisa la invitación, las orillas del iPhone y el «atrás». `tools/check-repo.js` cuida el peso.
