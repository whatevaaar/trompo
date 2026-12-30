# HANDOFF · Trompo

> La referencia viva: solo lo vigente. El porqué de cada decisión está en `docs/adr/`.

## Estado (30 dic 2026)

Patio de pruebas jugable contra una mano simulada: física 3D, gesto, tres habilidades, desgaste dentro de la partida, 27 armados y pinta por semilla, con el estilo «Patio dibujado» (ADR 0011). Tu trompo tiene el nombre que le pongas y se guarda en el aparato (ADR 0013). Sin sonido, colección ni apuestas.

## Visión

- **Piso:** cualquiera echa a andar un trompo. **Techo:** picar, golpear sin perder giro, montarse en otro.
- La física 3D es la esencia: lo interesante sale de ella y no de reglas.
- Tu trompo se siente tuyo y se ve distinto a otro con las mismas piezas.
- Vertical y para teléfono. Web en Vercel para ir rápido; después, app con hápticos nativos.

## Qué sigue

1. **Seguir jugándolo en un teléfono** y decidir si el jalón se siente bien (ADR 0012), si las tres habilidades son demasiadas y si montarse se logra a propósito.
2. **Sonido:** el zumbido que baja de tono es la barra de vida del trompo.
3. **Una estrategia por punta** en las manos simuladas, y con ella el triángulo de estilos (ADR 0009).
4. **Desgaste a la vista:** las piezas marcadas y rajadas se ven con grietas de tinta (ADR 0010).
5. **De a devis:** colección, apuesta y taller (ADR 0007).
6. Campañas.

## Pendientes

- Protección de `main` en GitHub.
- El estilo corre a 60 cuadros en computadora; falta medirlo en un teléfono de gama media.
- El control `piso/bailan` está en el filo (`tools/balance-controles.json`).
- El gesto solo se ha probado con mouse simulado: sus umbrales (`src/entrada/gesto.js`) piden dedos reales.
- Pruebas propias para `tools/check-*.js`. En Volteazo las tienen; aquí se portó el código sin ellas.
- Los nombres de piezas y acciones son provisionales.

## Cómo se trabaja

- Una rama y un PR por fase, y se integra solo en verde (ADR 0003).
- Cada función trae sus pruebas. Al tocar física, piezas, habilidades o manos, corre `npm run balance`.
- El tuning vive en tablas con nombre: `PISO` y `CHOQUE` (`src/fisica/mundo.js`), `CUERDA` (`src/partida/lanzar.js`), `AGUANTE` (`src/partida/dano.js`), `ESTABILIZA`, `RESPINGO` y `MANO` (`src/partida/habilidades.js`) y el catálogo (`src/piezas/catalogo.js`).
- Este archivo se actualiza reemplazando lo que dejó de ser cierto.
