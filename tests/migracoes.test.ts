import assert from "node:assert/strict";
import { test } from "node:test";
import { migracoesPendentes } from "../src/lib/migracoes.ts";

test("ordena e ignora o que já foi aplicado", () => {
  assert.deepEqual(
    migracoesPendentes(["0002_b.sql", "0001_a.sql", "leia.txt", "0003_c.sql"], ["0001_a.sql"]),
    ["0002_b.sql", "0003_c.sql"],
  );
});
