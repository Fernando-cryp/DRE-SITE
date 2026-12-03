import assert from "node:assert/strict";
import { test } from "node:test";
import { jsonLd } from "../src/lib/dados-estruturados.ts";

test("dados estruturados: um título com </script> não fecha a tag", () => {
  const saida = jsonLd({ "@type": "NewsArticle", headline: "Aviso </script><script>alert(1)</script>" });
  assert.equal(saida.includes("</script>"), false);
  assert.equal(saida.includes("<"), false);
  assert.equal(JSON.parse(saida).headline, "Aviso </script><script>alert(1)</script>");
});

test("dados estruturados: inclui o contexto do schema.org", () => {
  assert.equal(JSON.parse(jsonLd({ "@type": "GovernmentOrganization" }))["@context"], "https://schema.org");
});
