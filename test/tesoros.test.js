import test from "node:test";
import assert from "node:assert/strict";
import { acomodo } from "../src/interfaz/acomodo.js";
test("Tesoros conserva huecos y ejemplares al reabrir", () => {
  const a = acomodo(null);
  assert.equal(a.length, 12);
  assert.equal(a.filter((id) => id === -1).length, 4);
  [a[0], a[2]] = [a[2], a[0]];
  assert.deepEqual(acomodo(JSON.stringify(a)), a);
});
test("Un acomodo corrupto no duplica ni borra el trompo propio", () => {
  const a = acomodo(null);
  for (const raw of [
    "{",
    "null",
    "[]",
    JSON.stringify(a.with(0, 1)),
    JSON.stringify(a.with(0, "0")),
  ])
    assert.deepEqual(acomodo(raw), a);
});
