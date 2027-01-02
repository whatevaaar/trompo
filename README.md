# Trompo

Sucesor espiritual de Volteazo, en trompo. Armas el tuyo con punta, cuerpo y cabeza, lo lanzas y gana el último en pie. Se juega una campaña contra los vecinos de la cuadra, que te dan sus piezas, o una partida rápida contra uno o dos.

## Correrlo

Con Node 24: `npm ci`, `npm run dev` y abre http://localhost:5173.

`npm test` corre reglas, lint, pruebas, compilación y el recorrido en navegador (la primera vez, `npx playwright install chromium`). `npm run balance` juega miles de rondas y tarda unos ocho minutos.

## Cómo se juega

- **Apuntar:** arrastra la marca a donde quieres que caiga.
- **Jalar:** baja la argolla y suelta. Hacia donde la jales, izquierda o derecha, gira. Largo da fuerza. Rápido da giro, hasta donde conviene: con madre sale bravo, pero ladeado y se cansa antes.
- **Latigazo:** embiste hacia donde va el dedo, las veces que quieras. Cuesta estabilidad, y más si no le pegas a nadie.
- **Mantener:** te plantas. Quien te embista rebota y se ladea. Quema giro mientras aprietas.
- **Picada, arrastrando su botón:** una vez por ronda. Tu trompo salta y cae de punta donde apuntes. A un plantado lo acaba; quien se mueve la esquiva.

Alrededor hay un bordo: estrellar al otro contra él lo desestabiliza. Pierdes la ronda si tu trompo se detiene o se le rompe una pieza. Gana quien llega a dos.

El estilo está en `docs/estetica/patio-dibujado.md`, las decisiones en `docs/adr/`; el estado y lo que sigue, en `HANDOFF.md`.
