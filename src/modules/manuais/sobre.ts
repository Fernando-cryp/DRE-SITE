/**
 * Texto de apresentação de uma categoria da página Manuais: um parágrafo de abertura e um resumo em tópicos.
 * Fica no código (não no banco) porque muda pouco; a chave é o nome exato da categoria.
 */
export type SobreCategoria = {
  titulo: string;
  texto: string;
  resumo: { rotulo: string; texto: string }[];
  dica?: { texto: string; link: string; rotulo: string };
};

export const SOBRE_CATEGORIA: Record<string, SobreCategoria> = {
  SEI: {
    titulo: "O que é o SEI",
    texto:
      "O SEI (Sistema Eletrônico de Informações) é o sistema em que a Prefeitura de São Paulo cria, assina e tramita " +
      "documentos e processos administrativos em formato digital, sem papel. Ele foi desenvolvido pelo Tribunal Regional " +
      "Federal da 4ª Região (TRF4) e é usado por vários órgãos públicos do país.",
    resumo: [
      { rotulo: "Para que serve", texto: "Produzir, editar, assinar e enviar documentos e processos pela internet, em vez de usar papel." },
      { rotulo: "Vantagens", texto: "Mais agilidade e transparência, menos gasto com papel e impressão, menos risco de perder documentos e consulta fácil ao andamento de cada processo." },
      { rotulo: "Quem acessa", texto: "Servidores da Prefeitura entram pelo “Acesso ao SEI”. Quem não é servidor precisa primeiro se credenciar como usuário externo." },
      { rotulo: "Por onde começar", texto: "O manual do usuário (SME) traz o básico. RH, estágio e PTRF têm manuais próprios, e o procedimento operacional padrão mostra o passo a passo do trabalho no sistema." },
    ],
    dica: { texto: "Esqueceu a senha de assinatura do SEI?", link: "/tutoriais/como-redefinir-a-senha-do-wi-fi-e-da-assinatura-do-sei", rotulo: "Veja como redefinir" },
  },
};
