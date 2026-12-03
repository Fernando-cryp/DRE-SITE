import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Trilha } from "../src/components/Titulo.tsx";

test("trilha: só o último passo é a página atual; passo do meio sem endereço vira texto", () => {
  const html = renderToStaticMarkup(<Trilha passos={[{ rotulo: "Gestão" }, { href: "/admin/noticias", rotulo: "Notícias" }, { rotulo: "Editar" }]} />);
  assert.equal(html.match(/aria-current="page"/g)?.length, 1);
  assert.match(html, /<span aria-current="page">Editar<\/span>/);
  assert.match(html, /<li><span>Gestão<\/span><\/li>/);
  assert.match(html, /href="\/admin\/noticias"/);
});

test("trilha: último passo com endereço (categoria da notícia) continua link e não é a página atual", () => {
  const html = renderToStaticMarkup(<Trilha passos={[{ href: "/noticias", rotulo: "Notícias" }, { href: "/noticias?categoria=2", rotulo: "Avisos" }]} />);
  assert.equal(/aria-current/.test(html), false);
  assert.match(html, /href="\/noticias\?categoria=2"/);
});
