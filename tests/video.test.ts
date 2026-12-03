import assert from "node:assert/strict";
import { test } from "node:test";
import { idDoYoutube } from "../src/modules/tutoriais/video.ts";

test("reconhece somente links do YouTube", () => {
  for (const link of [
    "https://www.youtube.com/watch?v=abcDEF12_-3&t=10s", "https://youtu.be/abcDEF12_-3?si=x",
    "youtube.com/shorts/abcDEF12_-3", "https://m.youtube.com/live/abcDEF12_-3",
  ]) assert.equal(idDoYoutube(link), "abcDEF12_-3", link);
  for (const link of [
    "", "texto solto", "https://exemplo.com/watch?v=abcDEF12_-3", "https://youtube.com.exemplo.com/watch?v=abcDEF12_-3",
    "javascript:alert(1)", "https://youtu.be/curto",
  ]) assert.equal(idDoYoutube(link), null, link);
});
