// En qué estado está una pieza (ADR 0007). Lo usan el desgaste de la pelea y
// la colección, que además lo guarda: el orden es el número y no se cambia.

export const ESTADOS = ["sana", "marcada", "rajada", "rota"];
export const ROTA = ESTADOS.length - 1;
/** Con tantas rondas se gana la partida (ADR 0007). */
export const GANA = 2;
