# Gerador de assinatura de e-mail — design e plano

**Objetivo:** página `/assinatura` (exige login) que monta a assinatura de e-mail no padrão do modelo oficial
da DRE (`Modelo Assinatura (SERVIDOR).pptx`), para colar no Outlook.

## Decisões (aprovadas pelo usuário em 09/12/2026)
- Reproduzir o modelo .pptx: logo SME à esquerda, traço preto vertical, texto à direita.
  - Nome: Arial Black 14pt. Demais linhas: Arial 7pt, preto. Linha em branco (5pt) após o cargo.
  - Ordem: nome · "cargo – setor" · (vazio) · e-mail sublinhado · "Tel.: 11 3397-XXXX" ·
    "Diretoria Regional de Educação Pirituba | Jaraguá – DRE PJ" · "Rua Aurélia, 996, Vila Romana" ·
    "05046 000 | São Paulo | SP" · link https://educacao.sme.prefeitura.sp.gov.br (azul #0000FF, sublinhado).
  - No modelo o link exibia educacao.sme e apontava para portal.sme: aqui texto e destino são o mesmo endereço.
- O portal ainda não está na internet: o logo vai **embutido** (data URI) no HTML copiado; o Outlook guarda a imagem
  na assinatura. Quando houver APP_URL https, o logo pode passar a vir do portal (fora deste escopo).
- Alternativa: "Baixar imagem" (PNG desenhado em canvas, mesmo layout).
- Setor sugerido pelos Ramais; ao escolher um setor da lista, o telefone vem de "11 " + prefixo do tronco + ramal (4 dígitos).
- Campos preenchidos com nome, e-mail e setor do usuário logado; tudo editável.
- Endereço oficial do modelo também preenche `instituicao.endereco` (rodapé e dados estruturados).

## Arquivos
- `public/assinatura/logo-sme.png` — logo do modelo, recortado, 172×172 (exibido a 86px).
- `src/modules/assinatura/modelo.ts` — funções puras: `limpar`, `validar`, `telefoneDoRamal`, `htmlDaAssinatura`, `textoDaAssinatura`.
- `src/components/GeradorAssinatura.tsx` — formulário, prévia, copiar (Clipboard API ou evento copy) e baixar PNG.
- `src/app/assinatura/page.tsx` — exige login, lê logo e ramais.
- Links: página Suporte; `robots.ts` bloqueia `/assinatura`.
- `tests/assinatura.test.ts`.

## Verificação
- `npm run typecheck`, `npm test`, `npm run build`.
- Navegador (build de produção): página sem login → /entrar; com login → prévia igual ao modelo; copiar; baixar.
- Teste final do usuário: colar no Outlook, enviar para um endereço externo e comparar com o modelo.
