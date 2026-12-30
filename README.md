# Trompo

Sucesor espiritual de Volteazo, en trompo. Armas el tuyo con punta, cuerpo y cabeza, lo lanzas y gana el último en pie. Hoy es un patio de pruebas: la mecánica, sin campañas ni colección.

## Correrlo

Con Node 24: `npm ci`, `npm run dev` y abre http://localhost:5173.

`npm test` corre reglas, lint, pruebas, compilación y el recorrido en navegador (la primera vez, `npx playwright install chromium`). `npm run balance` juega miles de rondas y tarda unos ocho minutos.

## Cómo se juega

- **Apuntar:** arrastra la marca a donde quieres que caiga.
- **Jalar:** baja la argolla y suelta. Rápido da giro; largo, fuerza.
- **Mantener:** endereza, a cambio de giro.
- **Tocar:** respingo, una vez por ronda. Solo empuja si hay contacto en ese instante.
- **Arrastrar:** a la mano, una vez por ronda. Recoge tu trompo y lo suelta donde apuntes.

Pierdes la ronda si tu trompo se detiene o se le rompe una pieza. Gana quien llega a dos.

El estilo está en `docs/estetica/patio-dibujado.md`, las decisiones en `docs/adr/`; el estado y lo que sigue, en `HANDOFF.md`.
