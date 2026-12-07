# Identidade visual – Prefeitura de São Paulo (aplicada ao portal da DRE Pirituba/Jaraguá)

Fonte: *Manual de Identidade Visual 2025 – Prefeitura de São Paulo* (SECOM), 40 páginas.
O PDF original deve ficar na pasta do projeto (ex.: `docs/manual-identidade-visual.pdf`) para consulta.
Lei de referência: Lei nº 18.238, de 13/05/2025 (logomarca = brasão oficial + inscrição "Prefeitura de São Paulo").

## 1. Regras que valem para o portal (resumo)

1. **O manual não prevê logotipo próprio de DRE.** Só existem logotipos secundários de *secretarias* e *subprefeituras*.
2. **Logotipos secundários são "SOMENTE PARA USO INTERNO"** (documentos e comunicações internas). O manual diz textualmente: *"Todo material criado para uso em redes sociais, sites, comunicações externas deverá conter somente o logotipo principal da Prefeitura."*
   - **Portanto, no site usar apenas o logotipo principal "Prefeitura de São Paulo"** (brasão + texto).
   - O nome "Diretoria Regional de Educação Pirituba/Jaraguá" aparece como **texto do próprio site** (título, cabeçalho, rodapé), nunca como parte do logotipo.
   - **Não criar, desenhar ou imitar** um logotipo/brasão da DRE nem da SME. Não usar o brasão dourado (só para Prefeito e Cerimonial).
3. A assinatura da Prefeitura é **obrigatória** em materiais digitais de equipamentos municipais.
4. Os arquivos oficiais dos logotipos (PNG/SVG/PDF, todas as versões) são baixados pelo **usuário** em:
   `https://www.prefeitura.sp.gov.br/cidade/secretarias/upload/comunicacao/arquivos/manual_identidade_visual/logos/logotipo_prefeitura.zip`
   (o ambiente de nuvem não acessa esse endereço; o Claude local deve pedir ao usuário que baixe e coloque em `public/`, ou tentar baixar se tiver rede).
   Hoje o projeto usa `public/logo-prefeitura-sp.png` (já é a versão atual; conferir se é a de 2025 e preferir **SVG** do zip).

## 2. Versões permitidas do logotipo

| Versão | Quando usar |
|---|---|
| Colorida horizontal, fundo claro (texto preto) | Cabeçalho do site (fundo branco/claro). Principal. |
| Colorida horizontal, fundo escuro (texto branco) | Cabeçalho/rodapé sobre azul institucional. |
| Colorida vertical (claro/escuro) | Capas, páginas de login/cadastro, impressão. |
| Monocromática (claro/escuro/negativa) | Só quando só houver 1 cor (carimbo, fax, impressão P&B). |
| Inglês / Espanhol | Não necessárias agora. |

**Proibido (p. 22):**
- logo de letras pretas em fundo escuro, ou de letras brancas em fundo claro;
- distorcer proporção, girar, virar na diagonal;
- alterar proporção entre brasão e texto ou a distribuição dos elementos;
- usar em fundo complexo (foto, estampa) ou sem contraste;
- trocar a tipografia de "PREFEITURA DE SÃO PAULO";
- redesenhar, recolorir, aplicar sombra/efeito.

**Margem de preservação (p. 14):** área livre ao redor = **altura da letra "S"** de "SÃO PAULO", em todos os lados. Nada (texto, bordas, outros logos, imagens) dentro dessa área.
**Tamanho mínimo (p. 18, impresso):** 2 cm de largura. Na tela, nunca abaixo de ~120 px de largura na versão horizontal (para o texto continuar legível).
**Outros logotipos ao lado (p. 25):** no máximo 70% da altura/largura do logo da Prefeitura, alinhados pela base da linha "SÃO PAULO". Logos de governo estadual/federal ficam à **direita** da Prefeitura e exigem aprovação prévia das áreas de comunicação deles.
**Duas ou mais áreas assinando (p. 23-24):** nomes à esquerda do logo; mais de duas áreas → só o logo da Prefeitura.

## 3. Cores oficiais (p. 21)

| Nome | Pantone | CMYK | RGB | HEX | Uso |
|---|---|---|---|---|---|
| Verde (brasão) | 347 C | 100/0/100/0 | 0, 150, 64 | `#009640` | Cor do brasão; acento |
| Vermelho (brasão) | 485 C | 0/100/100/0 | 227, 6, 19 | `#E30613` | Cor do brasão; **alertas/erro, nunca decorativo** |
| Amarelo (brasão) | 108 C | 0/15/100/0 | 255, 213, 0 | `#FFD500` | Acento, destaque |
| Cinza claro | Cool Gray 2 C | 0/0/0/20 | 218, 218, 218 | `#DADADA` | Linhas, fundos neutros |
| Preto | Process Black C | 0/0/0/100 | 29, 29, 27 | `#1D1D1B` | Texto do logotipo |
| **Azul institucional (fundo padrão)** | 654 C | 100/80/35/25 | 23, 55, 95 | `#17375F` | **Cor padrão de fundo institucional** |
| Azul da placa de identidade | 3005 C | 90/50/15/0 | 0, 110, 166 | `#006EA6` | Placas; pode servir de azul de ação/links |

No próprio manual (capa/fundos escuros) aparecem também um azul-marinho mais escuro (≈ `#0A305A`) e um azul-claro de destaque (≈ `#8FD3FF`); **não são cores normatizadas**, são do layout do PDF. Usar com parcimônia ou derivar do `#17375F`.

### Diferenças em relação ao CSS atual (`src/app/estilos/01-base.css`)
O portal usa uma identidade "provisória" (comentário no topo do arquivo). Sugestão de troca:
- `--azul: #12355b` → `#17375F` (azul institucional oficial) e `--azul-fundo` um tom mais escuro derivado dele;
- `--verde: #1f6f54` → baseado em `#009640` (conferir contraste: `#009640` sobre branco dá ~3,6:1, **não passa em texto pequeno**; para texto/links usar versão escurecida, ex. `#00743A`, e o `#009640` só em fundos/ícones/faixas);
- `--amarelo: #f4b63f` → `#FFD500` (conferir contraste de texto sobre ele: usar azul/preto);
- `--erro: #9b2c2c` → pode virar vermelho do brasão escurecido para texto (`#B30410`), mantendo `#E30613` para ícones/faixas;
- `--linha`/neutros → `#DADADA`; texto principal `#1D1D1B`.
Manter acessibilidade WCAG AA (4,5:1 em texto) mesmo que isso exija versões escurecidas das cores oficiais.

## 4. Tipografia

- **Logotipo:** "PREFEITURA DE" em *Franklin Gothic Demi*; "SÃO PAULO" em *BengasiBold*; assinaturas de secretarias/subprefeituras em *Futura Md BT Bold* – tudo caixa alta. **São fontes só do logotipo (proprietárias); não usar no corpo do site e não redigitar o logotipo como texto.** Sempre usar a imagem oficial.
- **O manual não define fonte para sites/textos.** O próprio PDF é diagramado em **Work Sans** (títulos em peso alto, corpo regular/medium) – é uma boa escolha aberta e coerente com a Prefeitura.
- Situação atual do portal: títulos *Lexend* + corpo *Source Sans 3*. Decisão a tomar: manter, ou migrar para **Work Sans** (via `next/font/google`, já disponível no projeto) para ficar alinhado ao manual. Recomendação: Work Sans para títulos **e** texto, pesos 400/500/700, e remover Lexend/Source Sans.
- Títulos em caixa alta aparecem no manual, mas para leitura longa usar caixa normal; caixa alta só em rótulos curtos.

## 5. Como os documentos oficiais da Prefeitura se apresentam (referência de estilo)

- Faixa superior e inferior em azul institucional escuro, com texto branco e destaque em azul-claro.
- Títulos em azul-marinho (fundo claro) ou azul-claro (fundo escuro), peso alto.
- Muito espaço em branco; texto justificado no manual, mas para web preferir alinhado à esquerda.
- Faixa amarela com texto preto em letras maiúsculas é usada para avisos ("SOMENTE PARA USO INTERNO") → serve de modelo para avisos importantes no portal.
- Assinatura de e-mail/cartão: nome, cargo, nomenclatura da secretaria, e-mail @prefeitura.sp.gov.br, telefone, endereço com CEP, `www.prefeitura.sp.gov.br`. Útil para o **rodapé** (endereço, telefone da DRE, link da Prefeitura).

## 6. O que o Claude local deve fazer a seguir (sugestão de tarefa)

1. Ler o PDF (`docs/manual-identidade-visual.pdf`) e este arquivo.
2. Pedir ao usuário o `logotipo_prefeitura.zip` e colocar em `public/logos/` apenas as versões usadas (horizontal claro, horizontal escuro, vertical colorida), preferindo SVG. Não editar os arquivos.
3. Atualizar tokens de cor em `src/app/estilos/01-base.css` conforme a seção 3, validando contraste AA (rodar uma checagem e listar pares que falham).
4. Cabeçalho: logo horizontal em fundo claro (ou escuro sobre faixa azul), com margem de preservação = altura do "S"; ao lado, **texto** "Diretoria Regional de Educação Pirituba/Jaraguá" (não como imagem).
5. Rodapé: faixa azul `#17375F`, logo versão escura, endereço/telefone/e-mail **reais da DRE (pedir ao usuário; não inventar)**, link `www.prefeitura.sp.gov.br`.
6. Páginas de login/cadastro: logo vertical colorida em fundo claro.
7. Remover o comentário "identidade provisória" e documentar no `CLAUDE.md` que o site segue este manual.
8. Rodar `npm run build` e `npm test`, conferir em celular e desktop.
9. **Não** criar logotipo da DRE, não usar logos de secretarias, não usar o brasão dourado, não usar a fonte do logotipo como texto.

## 7. Pontos que dependem do usuário/TIC
- Confirmar com a SECOM/SME se existe autorização para usar logotipo próprio da DRE em site (o manual diz que não, para externo).
- Dados oficiais do rodapé (endereço, telefone, e-mail, horário) da DRE Pirituba/Jaraguá.
- Escolha final da fonte (Work Sans recomendada).
