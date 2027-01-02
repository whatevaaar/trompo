// Reglas recomendadas, sin números mágicos (ADR 0004) y módulos puros
// (ADR 0005). El formato lo decide Prettier.
import js from "@eslint/js";
import globals from "globals";
import numeros from "./tools/eslint-numeros.js";
import { pureza } from "./tools/eslint-pureza.js";

export default [
  { ignores: ["node_modules/", "dist/", "artifacts/", "**/*.css"] },
  js.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      "no-empty": ["error", { allowEmptyCatch: true }],
      "no-unused-vars": ["error", { varsIgnorePattern: "^_$" }],
    },
  },
  {
    files: ["test/**/*.js", "tools/**/*.js", "eslint.config.js"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // Las herramientas portadas de Volteazo leen archivos byte por byte.
    files: ["src/**/*.js", "tools/{balance,campo,juega,build,e2e}.js"],
    plugins: { trompo: numeros },
    rules: {
      "trompo/no-magic-numbers": [
        "error",
        {
          ignore: [-1, 0, 1, 2, 100],
          ignoreArrayIndexes: true,
          ignoreDefaultValues: true,
          ignoreClassFieldInitialValues: true,
        },
      ],
    },
  },
  {
    // Puro dibujo: sus números son puntos en el papel o centímetros.
    files: [
      "src/interfaz/apertura/dibujos.js",
      "src/dibujo/apertura/{papeles,lejos,hechura,paquete,puerta,camion}.js",
    ],
    rules: { "trompo/no-magic-numbers": "off" },
  },
  ...pureza(),
];
