# Progresso da reformulação — Portal DRE Pirituba/Jaraguá

Atualizado em 03/12/2026.

## Decisões (não mudar sem nova aprovação)

- Notícias reativadas (o redirect em `next.config.ts` foi removido).
- Nome mantido: **DRE Pirituba/Jaraguá**.
- **Sem coluna de destaque** no PostgreSQL: o destaque da página inicial é a notícia mais recente
  (`ORDER BY publicada_em DESC, id DESC`). Nenhuma migração nova foi criada (a última é `0009_cadastro.sql`).
- **Nenhum dado institucional inventado.** Campos sem dado oficial ficam vazios em `src/lib/instituicao.ts`
  e não aparecem nas páginas.
- Nada de alterações destrutivas: dados e funcionalidades existentes preservados.

## Etapas

| Etapa | Situação |
|---|---|
| 1. Diagnóstico | Concluída (02/12) |
| 2. Plano visual | Concluída e aprovada (02/12) |
| 3. Implementação | Concluída (02/12) |
| 4. Testes | Concluída (03/12): typecheck, 20/20 testes e build de produção OK |
| 5. Relatório final | Concluído (03/12): este arquivo |

## O que foi feito na etapa 3

**Notícias**
- Rotas `/noticias`, `/noticias/[slug]` e `/noticias/[slug]/capa` ativas; capas otimizadas por `next/image` (AVIF/WebP).
- Página inicial: destaque (mais recente) + 4 últimas; aviso para quem pode publicar quando não há notícias.
- Componentes `Noticia`, `Paginacao`, `Compartilhar`; notícias relacionadas por categoria.

**Design e responsividade**
- CSS reorganizado em `src/app/estilos/01-base` … `06-gestao`, importados por `layout.tsx`.
- Novo cabeçalho, rodapé, títulos, ícones (`Icones.tsx`) e estados de carregamento (`Carregando.tsx` + `loading.tsx`
  em busca, auditório, ramais e suporte).
- Páginas de erro (`error.tsx`, `not-found.tsx`), busca e suporte refeitas.
- Área de gestão (`/admin`) com menu lateral, painel com números e formulários padronizados.

**Segurança**
- `src/proxy.ts`: CSP com nonce, HSTS quando há HTTPS, limite de 1 MB para envios fora da gestão,
  redirecionamento para `/entrar` sem cookie de sessão.
- Limite de tentativas por IP (`src/lib/limite.ts`) nas ações de login/cadastro, além do limite por e-mail no banco.
- Cálculo de senha (scrypt) com no máximo 2 execuções simultâneas (`usuarios/senha.ts`).
- Validação de ids, uploads (somente imagens/PDF verdadeiros e nomes gerados pelo sistema) e mensagens de erro
  técnicas que não chegam à tela (`lib/formulario.ts`, `lib/uploads.ts`).
- Cabeçalhos `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; `poweredByHeader` desligado.

**SEO**
- `metadataBase`, Open Graph no layout e nas notícias, URLs canônicas.
- `sitemap.xml` dinâmico (páginas fixas + notícias e tutoriais publicados) e `robots.txt` bloqueando
  gestão, login, cadastro, busca e API.

## Verificação (03/12/2026)

- `npm run typecheck` — OK
- `npm test` — 20 testes, 20 aprovados
- `npm run build` — OK (Next.js 16.4.6)

## Pendências (dependem da DRE ou do usuário)

1. **Dados oficiais** em `src/lib/instituicao.ts`: endereço, horário de atendimento, e-mail geral,
   e-mail/horário/link de chamados do suporte de TIC e redes sociais. Hoje só o telefone geral (tronco) está preenchido.
2. **Teste visual no navegador** com o banco real (`npm run dev`), em celular e computador.
3. **Conferir `APP_URL` no `.env` de produção**: sitemap, robots, Open Graph e HSTS dependem dela (https://).
4. **Publicar as primeiras notícias** pela gestão, se ainda não houver nenhuma.

## Revisão visual (iniciada em 03/12/2026)

Servidor: `npm run dev` em http://localhost:3000 (banco conectado: `/api/saude` → ok).

**Verificação automática feita antes da revisão manual**
- 14 páginas públicas respondem 200; página inexistente e notícia inexistente → 404; `/admin` sem login → `/entrar` (307).
- 55 links internos das páginas principais: nenhum quebrado.
- Todas as páginas com um único `h1`, título e descrição; nenhuma imagem sem `alt`; nenhum `id` duplicado.
- Log do servidor sem erros nem avisos.
- `next dev` criou `AGENTS.md` na raiz (arquivo de instruções do Next.js, inofensivo; mantido).

**Problemas e observações encontrados**

| # | Onde | Observação | Situação |
|---|---|---|---|
| 1 | Notícias / início | Não há nenhuma notícia publicada: o destaque, a lista e a página de notícia não podem ser revisados visualmente. A página inicial esconde a seção para visitantes. | Aguardando: publicar uma notícia (real ou rascunho de teste) pela gestão |
| 2 | Tutoriais | Títulos cadastrados todo em maiúsculas ("COMO ABRIR TICKET", "EOL MANUAL ACESSO"). É conteúdo do banco, não do código. | Para decidir: corrigir pela gestão ou manter |
| 3 | Tutoriais | Endereço `como-consultar-chamados-no-fresh-2` sugere que já existiu outro tutorial com o mesmo título. | Conferir na gestão se há duplicado |

**Revisão manual (usuário)**: início e identidade visual · menu e navegação · notícias e conteúdo ·
área administrativa · computador e celular · botões, links e erros visuais. Registrar aqui o que for encontrado.

## Auditoria completa (03/12/2026)

Método: leitura de todo o código (src, scripts, migrações, deploy) + navegador real (Playwright + Edge)
em computador 1440px, tablet 820px e celular 390px, 13 páginas cada, com axe-core (acessibilidade),
console, transbordo horizontal, alvos de toque, teclado, login inválido e cabeçalhos HTTP. `npm audit`: 0 vulnerabilidades.
Plugins do Claude Code (Playwright etc.) não estavam instalados; o Playwright foi usado direto, fora do projeto.

**O que está bom (manter):** senhas com scrypt; tokens de sessão e de convite guardados como hash; link de senha de uso
único; limite por e-mail e por IP; resposta de login não revela cadastros; permissões conferidas em cada ação do servidor;
SQL 100% parametrizado; uploads validados pelo conteúdo e servidos fora de `public/`; CSP com nonce; reservas sobrepostas
impedidas pelo próprio banco; migrações em transação; exclusões com confirmação em duas etapas; sem transbordo em nenhuma
tela; menu do celular abre/fecha (Esc também); foco do teclado visível.

**Problemas encontrados**

| # | Gravidade | Área | Problema | Correção proposta |
|---|---|---|---|---|
| A1 | Alta | Banco | `src/db/index.ts`: o pool do PostgreSQL não trata o evento `error`. Se o banco reiniciar ou derrubar uma conexão ociosa, o processo Node cai e o portal sai do ar. | Registrar `pool.on("error")` com log |
| A2 | Alta (produção) | Configuração | `.env` só tem `DATABASE_URL`. Sem `APP_URL`, os links de senha apontam para `http://localhost:3000`, o cookie fica sem `Secure`, sem HSTS, e o sitemap/Open Graph usam localhost. | Usuário define `APP_URL=https://<endereço real>` no `.env` do servidor |
| B1 | Crítica (a11y) | Menu no celular | O botão do menu fica sem nome para leitores de tela: `.menu-botao span { display: none }` esconde também o texto oculto. | Nome acessível no botão |
| B2 | Séria (a11y) | Cores | `--texto-fraco` (#6a7a8f) tem contraste 4,38:1 (mínimo 4,5:1): dias da semana, dicas de campo. | Escurecer levemente o tom |
| B3 | Séria (a11y) | Logo | O link da marca tem `aria-label` diferente do texto visível (WCAG 2.5.3), em todas as páginas. | Remover o `aria-label`; o texto visível já basta |
| B4 | Séria (a11y) | Calendário | Dia com reservas: rótulo não contém o texto visível ("3 1"). | Texto oculto em vez de `aria-label` |
| B5 | Moderada (a11y) | Início | Duas áreas de busca sem nome distinto. | `aria-label` em cada uma |
| B6 | Moderada (a11y/UX) | Celular | Alvos de toque pequenos: links do rodapé (17px de altura), "Entrar" no topo (26px), botão do menu (38px), chips (34px). | Aumentar a área de toque no celular, sem mudar o visual |
| C1 | Média | SEO | Auditório: "Próximo mês" gera links infinitos (`?mes=`), indexáveis. | `noindex` nas variações com `?mes`/`?dia`; canônico em `/auditorio` |
| C2 | Baixa | SEO | Auditório, Ramais e Tutoriais sem descrição própria; página de tutorial sem canônico e sem trilha "Início / Tutoriais". | Descrições funcionais (sem dados institucionais) e canônico |
| E1 | Baixa | Código | Iframe do YouTube com `allowFullScreen` redundante (aviso no console). | Remover o atributo |
| E2 | Baixa | Gestão | "Recusar cadastro" apaga o pedido com um clique, sem a confirmação usada nas outras exclusões. | Confirmação em duas etapas |
| E3 | Baixa | CSS | Classes sem regra: `busca-clara`, `gestao-conteudo`. | Remover |

**Dependem da DRE/usuário (não serão inventados)**
- D1. Nenhuma notícia publicada: destaque, lista e página de notícia não puderam ser vistos com conteúdo.
- D2. Dados oficiais vazios em `src/lib/instituicao.ts` (endereço, horário, e-mails, chamados, redes).
- D3. Ramal **6878** aparece em "Compras e Aquisições" e em "Recursos Humanos" (lista de ramais): confirmar.
- D4. Sem foto do auditório: a página aceita `public/fotos/auditorio.jpg` (opcional).
- D5. Títulos de tutoriais em maiúsculas e possível duplicado (`...-fresh-2`): ajustar pela gestão.

Nenhuma correção proposta altera o banco de dados.

## Etapa 1 de correções — concluída (03/12/2026)

Autorizada pelo usuário: A1, B1–B6, E1, E2. Nenhuma alteração no banco, em dados institucionais ou em proteções de segurança.

| Item | Arquivo | O que mudou |
|---|---|---|
| A1 | `src/db/index.ts` | `pool.on("error")` registra a perda de conexão no log; o pool abre outra conexão no próximo pedido, sem derrubar o processo. |
| B1 | `src/components/Cabecalho.tsx`, `05-responsivo.css` | No celular, o rótulo "Menu/Fechar" sai da tela, mas segue como nome do botão ("Menu de navegação" / "Fechar o menu"). Botão com 44×44px. |
| B2 | `01-base.css` | `--texto-fraco` de #6a7a8f para #5d6d82: contraste de 4,66 a 5,28:1 (antes 3,86 a 4,38) em todos os fundos. |
| B3 | `src/components/Cabecalho.tsx` | Logo sem `aria-label`; nome lido: "DRE Pirituba/Jaraguá Diretoria Regional de Educação (página inicial)". |
| B4 | `src/app/auditorio/page.tsx` | Dias do calendário com texto oculto em vez de `aria-label` (ex.: "3 de dezembro, hoje, sem reservas"; "10 de dezembro, 1 reserva"). |
| B5 | `src/app/page.tsx` | Buscas da página inicial nomeadas "Buscar no portal" e "Buscar ramal". |
| B6 | `05-responsivo.css` | Só no celular: "Entrar" do topo, chips, links com seta, "voltar", links do rodapé e trilha com área de toque ≥ 40px. Visual do computador inalterado. |
| E1 | `src/app/tutoriais/[slug]/page.tsx` | Removido `allowFullScreen` (redundante); a tela cheia continua permitida pelo atributo `allow`. |
| E2 | `src/app/admin/usuarios/page.tsx` | "Recusar" cadastro agora abre uma confirmação ("Confirmar recusa"), como as demais exclusões. |

**Resultados**
- `npm run typecheck` OK · `npm test` 20/20 · `npm run build` OK.
- Playwright (Edge), 13 páginas × 3 telas: **0 violações de acessibilidade** (antes: 1 crítica, 3 sérias, 1 moderada),
  0 transbordo horizontal, 0 erros de console (exceto o 404 esperado da página inexistente).
- 15 testes de funcionamento, todos OK: logo; menu do celular (abre, fecha, navega); menu do computador; calendário
  (mês seguinte, escolha do dia, nomes); pedido do auditório exige login; login com senha errada; cadastro com e-mail
  fora do domínio; link de senha inválido; busca geral; busca de ramal; `/admin`, `/admin/usuarios`,
  `/admin/noticias/novo` e `/admin/reservas` redirecionam para `/entrar` sem login; vídeo sem aviso no console.
  Nenhum teste gravou dados (os formulários foram recusados antes de gravar).
- Observação: a reserva de 03/12 (13:30–16:00) aparece como **cancelada às 12:36** de hoje, feita pelo portal
  (consulta somente leitura). Os testes automáticos não entram com login, então não foram a causa.

**Não verificado no navegador (exige login de administrador)**: a nova confirmação de "Recusar" em
Gestão → Usuários e as demais telas da gestão. Build e typecheck passam; conferir manualmente com a sua conta.

## Etapa 2 de correções — concluída (03/12/2026)

Autorizada pelo usuário: C1, C2, E3. Nenhuma alteração no banco, em dados institucionais ou em segurança.

| Item | Arquivo | O que mudou |
|---|---|---|
| C1 | `src/app/auditorio/page.tsx` | Endereços com `?mes=` ou `?dia=` recebem `noindex, nofollow` e canônico `/auditorio`: o "Próximo mês" infinito não é mais rastreado. A navegação do calendário continua igual. |
| C2 | `src/app/auditorio/page.tsx`, `ramais/page.tsx`, `tutoriais/page.tsx` | Descrição própria (só texto funcional, sem dados institucionais) e canônico. Buscas e filtros (`?q=`, `?assunto=`) com `noindex, follow`, como já era em Notícias. |
| C2 | `src/app/tutoriais/[slug]/page.tsx` | Canônico, Open Graph (`article`) e `noindex` para rascunhos. Trilha "Início / Tutoriais / Assunto" no topo; o link de volta foi para o fim do texto ("Todos os tutoriais"), como em Notícias. O tutorial é lido do banco uma vez por visita (antes, duas). |
| C2 | `src/app/estilos/04-paginas.css` | A trilha dentro de `.leitura` não herda a numeração das listas do texto. |
| E3 | `ramais/page.tsx`, `tutoriais/page.tsx`, `admin/layout.tsx` | Removidas as classes sem regra `busca-clara` e `gestao-conteudo`. |

**Resultados**
- `npm run typecheck` OK · `npm test` 20/20 · `npm run build` OK.
- Metadados conferidos em 11 endereços: páginas principais indexáveis com descrição e canônico; variações do
  calendário `noindex, nofollow`; buscas/filtros `noindex, follow`; tutorial inexistente `noindex`.
- Playwright (Edge), 13 páginas × 3 telas: 0 violações de acessibilidade, 0 transbordo, 0 erros de console.
- 15 testes de funcionamento: todos OK (mesma lista da Etapa 1). Nenhum dado gravado.

**Ainda pendente**: A2 (`APP_URL` no `.env` do servidor) e D1–D5 dependem do usuário/DRE;
conferir a gestão com login de administrador (inclui a nova confirmação de "Recusar" cadastro).

## Pequenos ajustes opcionais

- ~~Classes `busca-clara` e `gestao-conteudo` sem regra de CSS~~: removidas na Etapa 2 (E3).

## Fase 1 do plano de melhorias — concluída (03/12/2026)

Git iniciado: `main` = versão de referência (`995d23f`); alterações no ramo `fase-1` (ainda sem commit).

| Item | O que mudou |
|---|---|
| D1 | `01-base.css`: o estilo de link do texto usa `:where()`, sem disputar com filtros, trilha, assuntos e tabelas. |
| U1 | `/busca` também procura **assuntos** (só os com tutorial publicado); `/tutoriais` sem resultado sugere assuntos (`src/lib/texto.ts`). |
| U3 | `AcoesEditor`: mesmos botões de editor em notícias, tutoriais e ramais. |
| S2 | O proxy não troca mais a CSP própria (`sandbox`) da capa de notícia; HSTS continua valendo para ela. PDF mantém a CSP de página. |
| S3 | Ações do auditório com `lerId`, `lerDecisao` e `falhaDeAcao`, como as demais. |
| P1 | Lista de notícias da gestão sem ler o texto; sitemap e contagens sem ler textos/conteúdos. |
| P2 | `Foto`: verificação do arquivo guardada por 1 minuto; `width`/`height` contra salto de layout. |
| C1/C2 | `sim` e `lerDecisao` sem cópias; removidas `definirEditorTic`/`definirEditorNoticias` (sem uso); componente `Trilha` único. |
| SEO | JSON-LD do órgão no início e `NewsArticle` nas notícias publicadas; canônico em `/suporte`; `lastmod` nos tutoriais do sitemap. |

**Resultados**: typecheck OK · `npm test` 32/32 · build OK · 36 páginas comparadas com a versão anterior
(status, h1, transbordo, console) sem regressão · PDF aberto no Edge e no Chrome · nenhum dado gravado.

**Ainda pendente**: 14 `style` inline nas telas de gestão; conferir a gestão com login de administrador;
testar o PDF no Firefox.

## Fase 2 do plano de melhorias — concluída (03/12/2026)

Ramo `fase-2` (a partir de `fase-1`), ainda sem commit.

| Item | O que mudou |
|---|---|
| D4 | Tutorial com o cabeçalho das páginas internas (trilha, ícone, título, selos de assunto/Vídeo/PDF). |
| F1 | Vídeo do YouTube só carrega ao clicar (`VideoYoutube`); o foco vai para o vídeo. |
| F2 | Estilo de impressão (`07-impressao.css`) e botão "Imprimir" em ramais, notícias e tutoriais. |
| A2 | Calendário: o Tab entra só no dia escolhido; setas, Home e End andam entre os dias (`CalendarioTeclado`). |
| A3 | Links do rodapé com 31 px de altura de clique (antes 17 px). |
| U2 | Notícia: prévia do texto com o mesmo componente da página pública; aviso ao sair com alterações não salvas. |
| U4 | Auditório: linha do tempo dos horários ocupados e botão "Pedir este dia". |
| F3 | Gestão de reservas: histórico (somente leitura) com quem aprovou, recusou ou cancelou, e quando. |
| Revisão | Trilha só marca como atual o último passo sem endereço; capa com CSP de arquivo também nos erros; datas de atualização das notícias em UTC; `dateModified` e telefone internacional no JSON-LD; contagem da busca sem duplicar assuntos. |

**Resultados**: typecheck OK · `npm test` 41/41 · build OK · 36 páginas comparadas com o fim da Fase 1 sem
regressão · histórico conferido no banco real em transação somente leitura · nenhum dado gravado.

**Ainda pendente**: conferir com login a prévia/aviso da notícia e o histórico de reservas; o aviso ao sair
não cobre Voltar/Avançar do navegador; a linha do tempo só foi vista com horários de exemplo (não há reserva confirmada).

## Fase 3 do plano de melhorias: nova identidade visual (03/12/2026)

Ramo `fase-3` (a partir de `fase-2`), ainda sem commit. A proposta foi aprovada a partir da prévia em
`docs/previa-fase-3/index.html`.

| Item | O que mudou |
|---|---|
| Fundamentos | Sem degradês nem sombras decorativas: sombra só no que flutua (topo rolado, menu, janela de acesso). Raio de 6 px e 8 px. Borda `#d6dee8`, superfície névoa `#f2f5f9`. Nenhum rótulo em caixa alta (rodapé, tabelas, contatos, categoria). |
| Início | Abertura em azul-noite liso com a busca e atalhos de assuntos. Faixa **Hoje na DRE** (`HojeNaDre`): data, situação do auditório, última notícia e telefone geral; cada item só aparece se o dado carregou. Notícias em lista com a data numa coluna própria. Serviços em lista: o item inteiro é o link, com um dado real (tutoriais publicados, auditório livre hoje). |
| Notícias | Busca e categorias na navegação lateral (como em tutoriais); lista com coluna de data (`LinhaNoticia`); a mais recente em destaque. |
| Notícia | Cabeçalho das páginas internas (trilha, título, categoria e data); texto alinhado à esquerda; "Mais notícias" em lista. |
| Páginas internas | `Titulo` sem o ícone decorativo; cabeçalho liso em névoa. Tutoriais em lista com linhas. Ramais sem caixa nem caixa alta, alinhado à esquerda. Calendário em grade única: hoje com borda superior amarela, dia escolhido em azul, última semana completa. |
| Links | Sem setas "→"; links sublinhados (inclusive "Todas as notícias", "Todos os tutoriais"). O ícone de "Assistir no YouTube" deixou de aparecer girado. |
| Rodapé | Sem a faixa azul/amarela; títulos em frase normal; "©… DRE Pirituba/Jaraguá, Prefeitura de São Paulo". |

**Testes novos** (`tests/identidade.test.tsx`): coluna de data, situação do auditório, faixa Hoje com e sem
dados, linha de notícia.

**Mudança de atalho**: a busca de ramal que ficava no cartão "Ramais" do início saiu; a busca geral do início
procura ramais e o telefone geral está na faixa Hoje. A gestão (telas com login) não foi redesenhada: herda só os
novos tokens (bordas, raios e sombras).

## Pedidos de 07/12/2026: Gabinete no auditório, página Manuais e vídeos

| Item | O que mudou |
|---|---|
| Gabinete | Contas com o setor "Gabinete" (maiúsculas/acentos indiferentes; também "Gabinete do ...") entram automaticamente na gestão do **Auditório**: pedidos, aprovar/recusar, cancelar e histórico. Administradores (TIC) continuam com o mesmo acesso. Regra em `ehDoGabinete`/`gereAuditorio` (`modules/usuarios/servico.ts`), conferida nas páginas e nas ações (`exigirGestorAuditorio`). "Assessoria de Gabinete" **não** entra. Na aprovação de cadastro aparece um aviso quando o setor é Gabinete. Textos do auditório: "o Gabinete confirma". |
| Manuais | Nova página `/manuais` (menu, rodapé, sitemap) com os links das ferramentas (EOL, SED...) e um e-mail de atendimento opcional por ferramenta (para a futura caixa compartilhada). Cadastro em Gestão → Manuais (administrador ou editor TIC). Só aceita links http(s). Nova migração `0010_manuais.sql` (só cria a tabela, começa vazia). |
| PDF nos manuais | Cada ferramenta pode ter um **PDF explicativo** (até 20 MB, mesmo armazenamento e validação dos PDFs de tutoriais), com "Ver PDF" e "Baixar" na página pública (`/manuais/[id]/pdf`). O link de acesso passa a ser opcional quando há PDF. Migração `0011_manuais_pdf.sql` (duas colunas novas, aplicada). Trocar, remover ou excluir apaga o arquivo antigo do disco. |
| Vídeos | O player do YouTube aparece pronto na página do tutorial (antes era preciso clicar em "Assistir ao vídeo"); o link do YouTube ficou só como alternativa. |

**Resultados**: typecheck OK · `npm test` 50/50 · build OK · migrações 0010 e 0011 aplicadas · vídeo tocando na página (Edge) · `/manuais` e menu conferidos.

**Pendente**: cadastrar os links oficiais do EOL e da SED; conferir com
uma conta do Gabinete. A caixa de e-mail compartilhada é criada fora do portal; quando existir, basta preencher o campo.

## Fase 4: identidade visual da Prefeitura (proposta e aplicada em 07/12/2026)

Ramo `fase-4-identidade`, criado a partir do commit `b705404` (Fase 3 + pedidos de 07/12).

- **Material analisado**: Manual de Identidade Visual 2025 da Prefeitura (SECOM), copiado para `docs/manual-identidade-visual.pdf`
  (veio da pasta antiga "DRE SITE"; é idêntico ao de Downloads) e o resumo `docs/IDENTIDADE-VISUAL.md`. Os PDFs ficam fora do Git (18 MB).
- **Regras que valem para o site**: só o logotipo principal (brasão + "Prefeitura de São Paulo"); logos de secretaria são de uso interno;
  margem de preservação = altura do "S"; cores oficiais `#17375F`, `#006EA6`, `#009640`, `#FFD500`, `#E30613`, `#DADADA`, `#1D1D1B`;
  o manual não define fonte para sites (ele próprio usa Work Sans).
- **Diagnóstico**: cores do portal não são as oficiais; nome da DRE colado ao logo (parece assinatura interna) e sem a margem do "S";
  logo com 118 px; números do calendário com aparência de máquina de escrever (algarismos tabulares da Public Sans); assuntos repetidos
  no início; rodapé sem logo e longo no celular; busca cortada no celular.
- **Proposta**: prévia em `docs/previa-fase-4/index.html` (Início, Auditório, Manuais, Entrar; computador e celular, antes e depois).
  Elemento marcante: a "placa de identificação" do manual (p. 37) no início e nas páginas internas.

### Aplicado no site (aprovado pelo usuário em 07/12/2026)

Sem mudança em banco, tabelas ou migrações; nenhuma funcionalidade removida. A cópia duplicada `docs/manual-identidade-.pdf` foi apagada a pedido.

- **Cores** (`01-base.css`): os nomes das variáveis continuam os mesmos, mas os valores agora são as cores oficiais (654 C `#17375F` em faixas e placas;
  3005 C `#006EA6` em links e botões). Tons derivados aparecem só onde o contraste AA exige: verde `#00753A` para texto (o `#009640` fica só
  no ponto "livre"), vermelho `#B30410` para texto de erro. Os cantos ficaram mais retos (4 px).
- **Fonte**: Work Sans (a do manual) no lugar da Public Sans; `themeColor` `#17375f`. O calendário e o dia da notícia usam algarismos comuns;
  tabelas e horários mantêm os tabulares.
- **Cabeçalho** (`Cabecalho.tsx`, `02-layout.css`, `05-responsivo.css`): saiu a barra "Prefeitura de São Paulo". O logo oficial passou a ter
  172 px (128 px no celular) e respeita a margem do "S". O nome da DRE ficou afastado do logo, como título do site. Buscar e Entrar
  (ou usuário, Gestão e Sair) estão à direita. O menu fica numa faixa azul abaixo. No celular e no tablet, o botão Menu abre um painel azul
  com a busca e a conta.
- **Placa** (`Titulo.tsx`): o cabeçalho das páginas internas virou a placa do manual (p. 37). Há uma nova propriedade opcional `acao`, que
  mostra um traço branco e a ação da página: Auditório → "Pedir a sala"; Manuais → "Central de suporte"; Suporte → "Pesquisar tutoriais"
  (o bloco repetido "Pesquisar tutoriais" saiu da grade de assuntos). No celular, o traço fica horizontal.
- **Início** (`page.tsx`, `04-paginas.css`): a abertura virou placa com a busca. Os assuntos agora aparecem uma vez só, em "Tutoriais por
  assunto", como blocos com barra azul. Em Serviços entraram Manuais e, quando não houver notícias, Notícias. "Hoje na DRE" agora tem fundo
  claro, quadrado amarelo no dia e ponto verde para "livre". O texto de exemplo da busca foi encurtado e não é mais cortado no celular.
- **Rodapé** (`Rodape.tsx`): faixa azul institucional, links do portal em 2 colunas e telefone em destaque. Os links de Acesso foram mantidos.
- **Logos oficiais**: o usuário colocou o pacote oficial em `docs/LOGO_PREFEITURADESAOPAULO/` (fora do Git, 105 MB). Três PNGs foram copiados
  **sem edição** para `public/logos/`: horizontal colorido para fundo claro (cabeçalho, no lugar do antigo `logo-prefeitura-sp.png`),
  horizontal colorido para fundo escuro (rodapé) e vertical colorido para fundo claro (Entrar, Cadastro, Definir senha). São importados
  em `src/lib/logos.ts`, e o `next/image` gera versões leves no tamanho exibido. Como os arquivos já trazem a margem de preservação,
  o CSS só os alinha à grade com margem negativa.
- **Impressão**: as regras foram ajustadas para a placa (sai em preto, sem traço nem ação).

**Verificação**: `typecheck` ok; `npm test` 50/50; `npm run build` ok. Playwright no build de produção: 12 páginas × 3 larguras
(1440, 820, 390) = 36 verificações, sem rolagem lateral, com 1 h1 por página e sem erros no console. No celular, o menu abre, fecha com
Esc e devolve o foco ao botão.

**Pendente do usuário**: dados oficiais da DRE (endereço, horário, e-mail) para o rodapé.

## Manuais de sistemas da SME, com categorias (07/12/2026)

Ramo `manuais-categorias`. Pedido: trazer para a página Manuais os manuais da wiki pública da DRE São Miguel
(https://dresaomiguel.com.br/wiki/), de forma simples e bem escrita. Decisões do usuário: **só manuais de sistemas**,
**com categorias** e **PDF copiado para o portal** (ou link oficial).

- **Banco (aprovado)**: migração `0012_manuais_categoria.sql`, que só acrescenta `categoria text NOT NULL DEFAULT ''`. Aplicada.
- **Página /manuais**: busca e categorias na lateral (com contagem), um bloco por categoria e filtro `?categoria=`.
  Os botões são "Acessar" (link), "Ver PDF"/"Baixar" (PDF guardado aqui) e "Baixar DOCX/PPTX/XLSX" (arquivo do Office na origem).
  No fim da página, uma nota indica a origem (materiais da SME, parte reunida a partir da wiki da DRE São Miguel).
- **Gestão > Manuais**: campo Categoria com sugestões das já usadas; a lista fica agrupada em blocos recolhíveis.
- **Importação** (`scripts/importar-manuais-sme.ts`, pode rodar de novo sem duplicar): **88 itens em 10 categorias**.
  As categorias são EOL: alunos e turmas (16), EOL: servidores e atribuição (31), SEI (7), SIG Escola e PTRF (5),
  Sistema Presença (8), Censo Escolar (4), PDDE Interativo (4), Portal de Suporte (5), Bens Patrimoniais (3) e SUPRI (4).
  73 PDFs foram baixados e guardados em `uploads` (cerca de 85 MB: **inclua no backup**). Legislação e acessos apontam para o
  site oficial da Prefeitura. Arquivos do Office e um PDF acima de 20 MB apontam para a origem.
- **Ficou de fora**: circulares, setores, contatos e orientações próprias da DRE São Miguel; formulários de RH
  (licenças, aposentadoria etc., que dependem de confirmar se o fluxo aqui é o mesmo); legislação de verbas.
- **Textos**: nomes e descrições reescritos a partir do título e da data de cada documento na origem, sem informação nova.

**Verificação**: typecheck ok; `npm test` 53/53 (3 testes novos: categoria, agrupamento e botão de arquivo); build ok.
Playwright (computador e celular): 88 itens, 10 grupos, sem rolagem lateral nem erros; filtro, busca e PDF (200, application/pdf) ok.

## Busca inteligente (07/12/2026)

Busca tolerante a erros de digitação, com sugestões enquanto a pessoa digita. Nenhuma mudança no banco.

- **Motor** (`src/lib/busca.ts`, sem banco): ignora acentos, maiúsculas e hífen ("e-mail" = "email"); aceita começo de palavra ("atrib"); tolera erros pelo tamanho da palavra (1 erro até 5 letras, 2 acima: "tiket", "presensa", "atribuisao", letras trocadas). Palavras de até 3 letras ("sei", "eol") e números só valem exatos ou como começo, para "sed" não virar "sei". Ignora "de", "para" etc.
- **Relevância:** nome pesa mais que categoria, e categoria mais que descrição. Buscar "sei" traz primeiro os manuais da categoria SEI.
- **"Você quis dizer…?"** em /busca, montado só com palavras que existem no site, na grafia original ("seii" → SEI).
- **/busca** passou a incluir **Manuais**, além de assuntos, tutoriais, notícias e ramais. Os grupos aparecem na ordem do melhor resultado. Nas notícias, entram também as que têm a palavra só no texto (busca do banco).
- **Páginas Manuais, Tutoriais e Ramais** usam o mesmo motor e ordenam por relevância. A lista de Notícias continua com a busca do banco, por causa da paginação.
- **Sugestões enquanto digita** (`src/components/CampoBusca.tsx` + `GET /api/sugestoes?q=&em=`):
  - aparecem a partir da 2ª letra, com até 8 itens públicos;
  - setas escolhem, Enter abre e Esc fecha; o leitor de tela anuncia a quantidade;
  - sem JavaScript, o campo funciona como antes;
  - nas páginas de Manuais, Tutoriais e Ramais, só sugere itens da própria área;
  - o acervo fica 20 s em memória no servidor.
- Ao abrir um manual pela sugestão, a página vai até ele e o destaca em amarelo (`#manual-ID`).
- Testes: `tests/busca-inteligente.test.ts` (8 testes). Total 61/61. Typecheck e build ok. Playwright no build de produção, PC e celular, sem erros no console e sem rolagem lateral.

## Suporte: link para o Suporte.SME (07/12/2026)

- No quadro "Falar com a TIC" da página Suporte, entrou o botão **Abrir chamado no Suporte.SME**, que abre https://suporte.sme.prefeitura.sp.gov.br/support/home em nova aba. Junto vai uma frase curta de orientação. "Ramais da TIC" continua no mesmo quadro, como botão secundário.
- Verificado com Playwright no build de produção, PC e celular: o link está correto, abre em nova aba, sem erros e sem rolagem lateral.

## Auditório: horário da DRE (07/12/2026)

Horário informado pela DRE: **segunda a sexta, das 7h às 18h; sábado e domingo, fechado**. Fica em `FUNCIONAMENTO` (`src/modules/auditorio/calendario.ts`), em um lugar só.

- Saiu o "Livre o dia todo". No Início, a faixa "Hoje na DRE" e o cartão do Auditório mostram "Livre das 7h às 18h", o número de reservas do dia ou "Fechado (fim de semana)".
- Página Auditório:
  - o horário aparece no texto de abertura, na legenda e no formulário;
  - sábados e domingos ficam em cinza no calendário, e o leitor de tela diz "DRE fechada";
  - no fim de semana, o dia diz que a DRE está fechada e não oferece "Pedir este dia";
  - o formulário já sugere o próximo dia útil;
  - a linha do tempo vai das 7h às 18h, e só se estende se uma reserva antiga sair dessa faixa.
- **Validação:** pedidos no sábado ou domingo, ou fora das 7h às 18h, são recusados com mensagem clara. Os campos de hora têm `min`/`max`. Reservas já existentes não foram alteradas.
- O rodapé (Atendimento) passou a mostrar "Segunda a sexta, das 7h às 18h" (`instituicao.horario`).
- Testes: 62/62, com novos casos de dia útil, horário e recusa de pedido. Typecheck e build ok. Playwright no build de produção, PC e celular, sem erros e sem rolagem lateral.

## Início: cartões de "Tutoriais por assunto" (07/12/2026)

- As caixas (E-mail institucional, Impressoras, Rede e internet, Sistemas da SME) agora têm o mesmo tamanho e ocupam a linha inteira: 4 por linha no PC, 2 no tablet e 1 no celular. Antes, tinham alturas diferentes e deixavam um vazio à direita.
- Cada caixa traz o ícone num quadrado azul-claro, como nos Serviços, e embaixo do nome a quantidade real de tutoriais publicados ("3 tutoriais" ou "Nenhum tutorial ainda"). A contagem vem de `assuntosComContagem` (`src/modules/tutoriais/servico.ts`), uma consulta só, sem mudança no banco.
- Ao passar o mouse, a borda fica azul e o fundo azul-claro.
- Verificado com Playwright no build de produção, em PC, tablet e celular: alturas iguais, sem rolagem lateral e sem erros. Testes 62/62 e typecheck ok.

## Manuais: explicação do SEI (08/12/2026)

- Na categoria SEI da página Manuais entrou o quadro **"O que é o SEI"**, com um parágrafo de abertura e um resumo: para que serve, vantagens, quem acessa e por onde começar. No fim, o link "Esqueceu a senha de assinatura do SEI?" leva ao manual de redefinição.
- O texto foi escrito por nós a partir da página da wiki da DRE São Miguel, sem copiar. Fica em `src/modules/manuais/sobre.ts` (`SOBRE_CATEGORIA`), sem mudança no banco. Para explicar outra categoria, basta acrescentar uma entrada com o nome exato dela.
- O quadro aparece ao navegar pela página (em todas as categorias ou só no SEI). Numa busca, não aparece, para a lista ficar enxuta.
- Verificado no build de produção, no PC e no celular: sem rolagem lateral, sem erros no console e o link da dica encontra o manual certo. Testes 62/62, typecheck e build ok.

## Novos manuais e manuais que viraram tutoriais (08/12/2026)

Comparação com a wiki da DRE São Miguel; o usuário escolheu os itens 1 a 4 da lista sugerida. Cópia do banco antes da mudança: `../copia-manuais-tutoriais-2026-12-08.json` (fora do projeto).

- **Novas categorias em Manuais** (`scripts/importar-manuais-sme.ts`, 31 itens):
  - Evolução funcional (14): requerimento, guias de remessa, atestados editáveis e os modelos 3 e 5 a 12 em PDF. Na origem, os nomes dos PDFs não batem com o conteúdo; aqui o nome segue o que está escrito em cada um.
  - Estágio probatório (6), Rede Somos (1), Tecnologias para Aprendizagem (7, do Acervo Digital da SME e da Unicamp) e Notícias e uso de imagem (3).
- **Ficaram de fora** por terem cabeçalho, e-mails ou fluxo da DRE São Miguel: modelos de memorando, ofício e ata (o "Modelo ATA" é, na verdade, um ofício); guia de promoção por merecimento 2026; orientações do estágio probatório; parecer final; termo de encerramento; formulários de permissão no SEI e de TIC; manual de envio de notícias. O memorando de frequência não existe mais na origem. O link da Portaria 56/SEGES/2023 não pôde ser conferido.
- **Viraram tutoriais** (`scripts/mover-manuais-para-tutoriais.ts`): o primeiro cadastro no Portal de Suporte (Sistemas da SME), a redefinição da senha do e-mail @edu e do @sme (E-mail institucional) e a do Wi-Fi e da assinatura do SEI (Rede e internet). O PDF é o mesmo arquivo; só a linha do manual saiu. Os manuais de sistemas (EOL, SEI etc.) continuaram em Manuais, porque são coleções consultadas por área.
- **Novo tutorial**: "Como configurar a assinatura do e-mail institucional" (passos do Outlook na Web e o padrão do Manual de Identidade Visual 2025).
- A dica do quadro do SEI agora leva ao tutorial da senha do Wi-Fi e da assinatura.
- **Bens Patrimoniais**: os 3 itens tinham saído do banco depois de 07/12; a importação os recriou, eles foram removidos de novo e saíram do script.
- **Pendente**: a página "Mande sua notícia" depende do e-mail e das regras de envio da nossa DRE. A da DRE São Miguel pede até 7 dias após o evento, de 3 a 10 fotos e o modelo de notícia.
- Verificação: 79 PDFs em Manuais e os 4 PDFs dos tutoriais ok; testes 62/62, typecheck e build ok; Playwright em PC e celular sem rolagem lateral.

## Gestão de notícias, exclusão de reservas e nota dos manuais (08/12/2026)

- **Gestão > Notícias** com novo layout:
  - busca pelo título e abas de situação com contagem;
  - cada notícia numa linha com a capa em miniatura (sai no celular), a situação, a data e os botões Editar e Ver;
  - **troca de categoria direto na lista**: o botão "Mover" aparece ao escolher outra categoria; muda só a categoria (`trocarCategoria`), sem mexer no texto, na data ou na capa;
  - no painel Categorias, a quantidade de notícias de cada uma; clicar filtra a lista, e o botão Excluir só aparece em categoria vazia.
- **Gestão > Auditório**: "Excluir reserva" nas próximas reservas confirmadas e no histórico. Vale para reserva passada, de hoje, futura, recusada ou cancelada, e é sempre manual, com confirmação. A reserva sai de vez do banco (`excluirReserva`) e, com isso, do calendário e do histórico.
- **Manuais**: saiu a nota sobre a origem dos materiais (wiki da DRE São Miguel) e a classe `nota-fonte` que só ela usava.
- **Correção**: no celular, o menu da gestão alargava todas as páginas da gestão (rolagem lateral). O defeito era antigo; agora o menu rola dentro dele mesmo.
- Testes: 65/65, com 3 novos em `tests/gestao-noticias-reservas.test.ts`. Typecheck e build ok. Playwright com login do usuário: troca de categoria testada (ida e volta, a notícia ficou como estava) e telas de notícias e auditório no PC e no celular sem rolagem lateral. Nenhuma reserva foi excluída no teste.
