// Uso: npx tsx --env-file=.env scripts/mover-manuais-para-tutoriais.ts
//
// 08/12/2026. Leva para Tutoriais os manuais que ensinam uma tarefa só, do começo ao fim, para qualquer servidor
// (redefinir uma senha, fazer o primeiro cadastro), e cria o tutorial de assinatura do e-mail institucional.
// Os manuais de sistemas (EOL, SEI, SIG Escola...) continuam em Manuais: são coleções consultadas por área.
//
// - O PDF não é copiado nem apagado: o tutorial passa a usar o mesmo arquivo, e só a linha do manual sai do banco.
// - Tudo numa transação. Pode rodar de novo: tutorial que já existe (mesmo título) não é recriado.
import pg from "pg";
import { criar } from "../src/modules/tutoriais/servico.ts";

const ASSUNTO = { email: "E-mail institucional", sistemas: "Sistemas da SME", rede: "Rede e internet" } as const;

const mover: { manual: string; titulo: string; assunto: keyof typeof ASSUNTO; texto: string }[] = [
  {
    manual: "Portal de Suporte: primeiro cadastro",
    titulo: "Como fazer o primeiro cadastro no Portal de Suporte",
    assunto: "sistemas",
    texto: "Como fazer o primeiro cadastro de servidor no Portal de Suporte da SME (Freshservice), onde se abrem e acompanham os chamados, e como alterar os dados do perfil depois.\n\nO passo a passo, com as telas do sistema, está no manual em PDF.",
  },
  {
    manual: "Redefinir a senha do e-mail @edu",
    titulo: "Como redefinir a senha do e-mail @edu",
    assunto: "email",
    texto: "Como o servidor municipal redefine a senha do e-mail institucional @edu quando a esquece ou ela expira.\n\nO passo a passo, com as telas, está no manual em PDF.",
  },
  {
    manual: "Redefinir a senha do e-mail @sme",
    titulo: "Como redefinir a senha do e-mail @sme",
    assunto: "email",
    texto: "Como o servidor municipal redefine a senha do e-mail institucional @sme quando a esquece ou ela expira.\n\nO passo a passo, com as telas, está no manual em PDF.",
  },
  {
    manual: "Redefinir a senha do Wi-Fi e da assinatura do SEI",
    titulo: "Como redefinir a senha do Wi-Fi e da assinatura do SEI",
    assunto: "rede",
    texto: "Como o servidor municipal redefine a senha usada no Wi-Fi da rede e para assinar documentos no SEI.\n\nO passo a passo, com as telas, está no manual em PDF.",
  },
];

const ASSINATURA = {
  titulo: "Como configurar a assinatura do e-mail institucional",
  assunto: "email" as const,
  texto: `A assinatura aparece no fim de cada mensagem enviada pelo e-mail institucional. Ela deve seguir o Manual de Identidade Visual da Prefeitura de São Paulo (2025), que vale para todos os órgãos e define letras, formato e tamanho.

Antes de começar, tenha em mãos:

- seu nome;
- seu cargo ou função;
- o setor e a unidade onde você trabalha;
- o telefone de contato do setor.

No e-mail aberto pelo navegador (Outlook na Web):

1. Clique na engrenagem de Configurações, no canto superior direito.
2. Entre em Conta e depois em Assinaturas.
3. Se já houver uma assinatura, apague todo o conteúdo da caixa.
4. Escreva ou cole a nova assinatura.
5. Escolha se ela entra nas mensagens novas e nas respostas.
6. Clique em Salvar.

Dicas:

- Prefira a assinatura em texto, e não como imagem: o texto é lido pelos leitores de tela e não vira anexo nas mensagens.
- Atualize a assinatura sempre que mudar de setor, cargo ou telefone.
- Em caso de dúvida sobre o padrão, consulte o Manual de Identidade Visual no site da Prefeitura de São Paulo.`,
};

async function main() {
  const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
  const q = async (sql: string, valores: unknown[] = []) => (await cliente.query(sql, valores)).rows;
  try {
    await q("BEGIN");
    const [admin] = await q("SELECT id FROM usuarios WHERE administrador AND ativo ORDER BY id LIMIT 1");
    if (!admin) throw new Error("Nenhum administrador ativo para constar como autor.");
    const assuntos = new Map((await q("SELECT id, nome FROM assuntos")).map((l) => [l.nome as string, Number(l.id)]));
    const assuntoId = (chave: keyof typeof ASSUNTO) => {
      const id = assuntos.get(ASSUNTO[chave]);
      if (!id) throw new Error(`Assunto não encontrado: ${ASSUNTO[chave]}`);
      return id;
    };
    const existe = async (titulo: string) => (await q("SELECT 1 FROM tutoriais WHERE lower(titulo) = lower($1)", [titulo])).length > 0;

    for (const m of mover) {
      const [manual] = await q("SELECT id, pdf_arquivo, pdf_nome FROM manuais WHERE nome = $1", [m.manual]);
      if (await existe(m.titulo)) {
        // Já movido antes; se o manual ainda estiver lá (importação rodada de novo), ele sai.
        if (manual) await q("DELETE FROM manuais WHERE id = $1", [manual.id]);
        console.log(`já existe  ${m.titulo}${manual ? " (manual repetido removido)" : ""}`);
        continue;
      }
      if (!manual?.pdf_arquivo) { console.log(`sem manual ${m.manual}: nada a mover`); continue; }
      await criar(q, Number(admin.id), { titulo: m.titulo, assuntoId: assuntoId(m.assunto), conteudo: m.texto, publicado: true },
        { arquivo: manual.pdf_arquivo, nome: manual.pdf_nome ?? "manual.pdf" });
      await q("DELETE FROM manuais WHERE id = $1", [manual.id]);
      console.log(`movido     ${m.manual} -> ${m.titulo}`);
    }

    if (await existe(ASSINATURA.titulo)) console.log(`já existe  ${ASSINATURA.titulo}`);
    else {
      await criar(q, Number(admin.id), { titulo: ASSINATURA.titulo, assuntoId: assuntoId(ASSINATURA.assunto), conteudo: ASSINATURA.texto, publicado: true });
      console.log(`criado     ${ASSINATURA.titulo}`);
    }
    await q("COMMIT");
  } catch (erro) {
    await q("ROLLBACK");
    throw erro;
  } finally {
    await cliente.end();
  }
}

main().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});
