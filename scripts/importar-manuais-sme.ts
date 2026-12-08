// Uso: npx tsx --env-file=.env scripts/importar-manuais-sme.ts
//
// Importa para a página Manuais os manuais de sistemas da SME reunidos na wiki pública da DRE São Miguel
// (https://dresaomiguel.com.br/wiki/), levantada em 07/12/2026. Só entram manuais de sistemas, que valem para
// qualquer DRE; nada que seja específico de São Miguel (circulares, setores e contatos deles).
//
// - PDF: baixado e guardado no portal (UPLOADS_DIR), para o link não quebrar se a origem mudar.
// - Legislação e páginas de acesso: link para a fonte oficial da Prefeitura.
// - Arquivos do Office (DOCX, PPTX, XLSX) e PDFs acima de 20 MB: link para o arquivo na origem.
//
// Pode rodar de novo: itens que já existem (mesmo nome) são pulados.
import pg from "pg";
import { apagarPdf, salvarPdf } from "../src/modules/tutoriais/arquivos.ts";
import { salvar } from "../src/modules/manuais/servico.ts";

const ORIGEM = "https://dresaomiguel.com.br/wp-content/uploads/";

// pdfNome: nome do arquivo ao baixar, quando o da origem não serve (está errado ou leva o nome de outra DRE).
type Item = { nome: string; descricao: string; pdf?: string; pdfNome?: string; link?: string; email?: string };
type Categoria = { categoria: string; itens: Item[] };

/** Descrição padrão dos manuais do EOL: o que o manual ensina e a data da versão que consta no título. */
const eol = (nome: string, assunto: string, data: string, pdf: string): Item => ({
  nome, descricao: `Passo a passo no EOL: ${assunto}. Versão de ${data}.`, pdf: `2026/09/${pdf}`,
});

const dados: Categoria[] = [
  {
    categoria: "EOL: alunos e turmas",
    itens: [
      eol("Cadastro geral do aluno", "como fazer e atualizar o cadastro do aluno", "16/06/2025", "cadastro-aluno-geral.pdf"),
      eol("Cadastro do aluno: filiação 1 e 2", "como preencher a filiação no cadastro do aluno", "31/07/2019", "cadastro-aluno-filiacao-1-e-2.pdf"),
      eol("Correção das coordenadas do endereço do aluno", "como corrigir a localização do endereço do aluno no mapa", "31/07/2019", "correcao-das-coordenadas-do-cadastro-no-mapa.pdf"),
      eol("Nome alternativo: social ou afetivo", "como registrar o nome social ou afetivo do aluno", "18/05/2021", "nome-alternativo-social_afetivo.pdf"),
      eol("Sigilo de dados dos alunos", "como proteger os dados dos alunos no sistema", "07/08/2019", "manual-–-sigilo-de-dados-dos-alunos.pdf"),
      eol("Obter RA estadual", "como obter o RA estadual do aluno", "16/06/2025", "obter-ra-estadual.pdf"),
      eol("Criação de turma de programa", "como criar turmas de programas", "16/06/2025", "criacao-de-turma.pdf"),
      eol("Cópia de turmas para o próximo ano", "como copiar as turmas para o ano seguinte", "01/08/2019", "copiar-turmas-proximo-ano.pdf"),
      eol("Extinção de turmas", "procedimentos para extinguir turmas", "19/09/2019", "procedimentos-para-extiguir-turmas.pdf"),
      eol("Liberação de ambiente, turno e grade", "como liberar ambiente, turno e grade", "16/06/2025", "liberar-ambiente-_-turno_grade.pdf"),
      eol("Liberação de turno e duração", "como liberar turno e duração", "17/06/2025", "liberar-turno-_duracao.pdf"),
      eol("Matrícula em turmas secundárias do Ensino Médio", "matrícula nas turmas secundárias do Ensino Médio (unidade de percursos)", "15/12/2021", "matricula-nas-turmas-secundarias-ens-medio_.pdf"),
      eol("Transferência na Educação Infantil", "transferência e intenção de transferência na Educação Infantil", "22/09/2020", "transferencia-e-intencao-de-transferencia.pdf"),
      eol("Solicitação de transferência na Educação Infantil", "como solicitar a transferência de alunos da Educação Infantil", "07/08/2019", "manual-_tranferencia-de-educacao-infantil.pdf"),
      eol("Rematrícula na Educação Infantil em outra escola", "rematrícula de aluno da Educação Infantil em outra escola", "27/10/2022", "rematricula-de-educacao-infantil-em-outra-escola.pdf"),
      eol("Indicação para continuidade na Educação Infantil", "processo de indicação para continuidade na Educação Infantil", "22/09/2020", "indicacao-para-continuidade-ensino-infantil.pdf"),
    ],
  },
  {
    categoria: "EOL: servidores e atribuição",
    itens: [
      eol("Alimentação do sistema Escola On-line", "orientações sobre a alimentação do sistema", "04/12/2024", "alimentacao-do-sistema-escola-on-line.pdf"),
      eol("Cadastro de servidores", "como cadastrar servidores", "04/12/2024", "cadastro-de-servidores.pdf"),
      eol("Dados pessoais do servidor", "como consultar e atualizar os dados pessoais do servidor", "05/12/2024", "dados-pessoais.pdf"),
      eol("Gestão de funcionário externo (convênio)", "como cadastrar funcionários externos de convênio", "21/02/2020", "gestao-funcionario-externo-1.pdf"),
      eol("Cargo base", "como registrar o cargo base do servidor", "05/12/2024", "cargo-base.pdf"),
      eol("Cargo sobreposto", "como registrar o cargo sobreposto", "05/12/2024", "cargo-sobreposto.pdf"),
      eol("Função atividade", "como registrar a função atividade", "05/12/2024", "funcao-atividade.pdf"),
      eol("Jornada", "como registrar a jornada do servidor", "05/12/2024", "jornada.pdf"),
      eol("Desligamento de jornada", "como fazer o desligamento de jornada", "26/02/2025", "desligamento-de-jornada.pdf"),
      eol("Geração de NA de jornada", "como gerar a NA de jornada", "26/02/2025", "gerar-na.pdf"),
      eol("Lotação", "como registrar a lotação do servidor", "05/12/2024", "lotacao.pdf"),
      eol("Laudo médico", "como registrar laudos médicos", "05/12/2024", "laudo-medico.pdf"),
      eol("Habilitação", "como registrar a habilitação do servidor", "11/12/2024", "habilitacao.pdf"),
      eol("Curso e título", "como registrar cursos e títulos", "11/12/2024", "curso-titulo.pdf"),
      eol("Cursos superiores", "como registrar cursos superiores", "11/12/2024", "cursos-superiores.pdf"),
      eol("Histórico de atos", "como consultar o histórico de atos do servidor", "11/12/2024", "historico-de-atos.pdf"),
      eol("Evolução: Quadro de Apoio", "evolução funcional do Quadro de Apoio", "11/12/2024", "evolucao-quadro-apoio.pdf"),
      eol("Evolução: Quadro do Magistério", "evolução funcional do Quadro do Magistério", "11/12/2024", "evolucao-quadro-magisterio.pdf"),
      eol("Inscrição para contratação", "como fazer a inscrição para contratação", "11/12/2024", "inscricao-contratacao.pdf"),
      eol("Classes do professor", "como consultar e registrar as classes do professor", "26/02/2025", "classes-do-professor.pdf"),
      eol("Classificação de professores", "como fazer a classificação de professores", "26/02/2025", "classificacao-de-professores.pdf"),
      eol("Professores da escola", "como consultar os professores da escola", "26/02/2025", "professores-da-escola.pdf"),
      eol("Atualização da ficha de pontuação do servidor", "como atualizar a ficha de pontuação", "26/02/2025", "atualiza-ficha-de-pontuacao-do-servidor.pdf"),
      eol("Atualização da unidade de atribuição pelo RF", "como atualizar a unidade de atribuição pelo RF", "26/02/2025", "atualiza-unidade-de-atribuicao-rf.pdf"),
      eol("Módulo de atribuição de aulas", "visão geral do módulo de atribuição de aulas", "26/02/2025", "atribuicao-de-aulas-2025.pdf"),
      eol("Atribuição de aulas pela escola", "como a escola faz a atribuição de aulas", "26/02/2025", "atribuicao-de-aulas-escola.pdf"),
      eol("Relatório de atribuição de aulas da escola", "como emitir o relatório de atribuição de aulas", "26/02/2025", "atribuicao-de-aulas-da-escola-relatorio.pdf"),
      eol("Saldo de classes a atribuir", "como consultar o saldo de classes a atribuir", "26/02/2025", "sca-saldo-de-classe-a-atribuir.pdf"),
      eol("Relatório da ficha do servidor", "como emitir o relatório da ficha do servidor", "27/02/2025", "relatorio.pdf"),
      eol("Remoção no EOL Servidor", "como fazer o pedido de remoção no EOL Servidor", "11/09/2025", "manual-remocao-eol-servidor-2025.pdf"),
      eol("Remoção pelo aplicativo EOL Servidor", "como fazer o pedido de remoção pelo aplicativo", "17/09/2025", "manual-app-eol-servidor-2025.pdf"),
    ],
  },
  {
    categoria: "SEI",
    itens: [
      { nome: "Acesso ao SEI", descricao: "Entrada do Sistema Eletrônico de Informações (SEI) para servidores da Prefeitura.", link: "https://sei.prefeitura.sp.gov.br/" },
      { nome: "SEI: acesso de usuário externo", descricao: "Entrada e credenciamento no SEI para usuários externos, que não são servidores da Prefeitura.", link: "https://sei.prefeitura.sp.gov.br/credenciamento" },
      { nome: "SEI: manual do usuário (SME)", descricao: "Manual do usuário do SEI para a Secretaria Municipal de Educação.", pdf: "2025/06/SEI_Manual_do_Usuario_SME.pdf" },
      { nome: "SEI: manual do usuário (RH)", descricao: "Manual do usuário do SEI para os processos de recursos humanos.", pdf: "2025/06/SEI_Manual_do_Usuario_RH.pdf" },
      { nome: "SEI: manual do usuário (estágio)", descricao: "Manual do usuário do SEI para os processos de estágio.", pdf: "2025/06/SEI_Manual_do_Usuario_Estagio.pdf" },
      { nome: "SEI: manual do usuário (PTRF)", descricao: "Apresentação com o uso do SEI nos processos do PTRF.", link: `${ORIGEM}2025/06/SEI_Manual_do_Usuario_PTRF.pptx` },
      { nome: "SEI: procedimento operacional padrão", descricao: "Procedimento operacional padrão (POP) para o trabalho no SEI.", pdf: "2025/06/SEI_Procedimento_Operacional_Padrao.pdf" },
    ],
  },
  {
    categoria: "SIG Escola e PTRF",
    itens: [
      { nome: "Manual do SIG Escola (associações)", descricao: "Manual do SIG Escola para as associações das unidades. Versão de novembro de 2022.", pdf: "2025/04/MANUAL_SigEscola_Associa__o_Nov_2022.pdf" },
      { nome: "Manual do SIG Escola: visão DRE", descricao: "Manual do SIG Escola na visão da Diretoria Regional de Educação. Versão de abril de 2023.", pdf: "2025/04/MANUAL_SIG_ESCOLA_VISAO_DRE_ABRIL_2023.pdf" },
      { nome: "SIG Escola: perguntas e respostas", descricao: "Perguntas e respostas sobre o SIG Escola para as associações (versão 6).", pdf: "2025/04/Perguntas_e_Respostas___Sig_Escola_versao6_Associacao.pdf" },
      { nome: "PTRF na Sala de Aula Digital", descricao: "Manual para uso do PTRF na Sala de Aula Digital. Versão 2, de 07/01/2025.", pdf: "2026/02/SAD-Manual-para-uso-do-PTRF-V2_07012025.pdf" },
      { nome: "Planilha do PAA (2023)", descricao: "Planilha oficial do PAA, versão 1.1 de 04/04/2023. Arquivo do Excel com macros.", link: `${ORIGEM}2025/04/PAA_Versao_1.1.2023_04_04_2023_oficial-em-04_04_2023.xlsm` },
    ],
  },
  {
    categoria: "Sistema Presença",
    itens: [
      { nome: "Sistema Presença: tutorial básico", descricao: "Tutorial básico de uso do Sistema Presença, do MEC.", link: `${ORIGEM}2025/06/Tutorial-Presenca.pptx` },
      { nome: "Sistema Presença: material da reunião de 2026", descricao: "Apresentação usada na reunião sobre o Sistema Presença em 2026.", link: `${ORIGEM}2026/04/Sistema-Presenca-2026.pptx` },
      { nome: "Sistema Presença: orientações de 2024", descricao: "Orientações de 2024 para o registro no Sistema Presença.", link: `${ORIGEM}2025/06/Presenca-Orientacoes-2024.pptx` },
      { nome: "Sistema Presença: guia rápido 4", descricao: "Guia rápido de registro de frequência no Sistema Presença (parte 4).", pdf: "2025/06/GUIA-RAPIDO-Registro-Frequencia-4.pdf" },
      { nome: "Sistema Presença: guia rápido 5", descricao: "Guia rápido de registro de frequência no Sistema Presença (parte 5).", pdf: "2025/06/GUIA-RAPIDO-Registro-Frequencia-5.pdf" },
      { nome: "Sistema Presença: perguntas frequentes", descricao: "Perguntas frequentes sobre o registro de frequência no Sistema Presença.", pdf: "2025/06/FAQ-Frequencia.pdf" },
      { nome: "Decreto federal nº 10.852/2021", descricao: "Decreto que regulamenta o Programa Auxílio Brasil, citado nos materiais do Sistema Presença.", pdf: "2025/06/Decreto-10852-21.pdf" },
      { nome: "Medida Provisória nº 1.061/2021", descricao: "Medida provisória que instituiu o Programa Auxílio Brasil, citada nos materiais do Sistema Presença.", pdf: "2025/06/MedidaProvisoria-1061-21.pdf" },
    ],
  },
  {
    categoria: "Censo Escolar",
    itens: [
      { nome: "Manual do módulo Censo MEC do EOL", descricao: "Manual do módulo Censo MEC do EOL, edição de 2025.", pdf: "2025/05/Manual-do-Modulo-Censo-MEC-do-EOL_2025.pdf" },
      { nome: "Módulo Censo do EOL: material de apoio 2026", descricao: "Material de apoio de 2026 sobre o módulo Censo do EOL.", pdf: "2026/05/2026-Material-EOL-Modulo-Censo.pdf" },
      { nome: "EducaCenso: material de apoio", descricao: "Material de apoio sobre o EducaCenso, de maio de 2025.", pdf: "2025/05/Material-EducaCenso-05_2025.pdf" },
      { nome: "Portaria SME nº 6.065/2026 (Censo Escolar)", descricao: "Portaria de 15 de maio de 2026 sobre o Censo Escolar.", pdf: "2026/05/PORTARIA-SME-No-6.065-DE-15-DE-MAIO-DE-2026-CENSO-ESCOLAR.pdf" },
    ],
  },
  {
    categoria: "PDDE Interativo",
    itens: [
      { nome: "PDDE Interativo: Educação Conectada 2026", descricao: "Tutorial para as escolas do Programa de Inovação Educação Conectada 2026 no PDDE Interativo.", pdf: "2026/05/ENEC_PIEC26_Tutorial-ESCOLAS-2026-PDDE-Interativo.pdf" },
      { nome: "Monitoramento PAF-PIEC", descricao: "Material sobre o monitoramento do PAF do Programa de Inovação Educação Conectada.", pdf: "2026/05/MONITORAMENTO-PAF-PIEC.pdf" },
      { nome: "Educação Conectada: perguntas do monitoramento", descricao: "Apoio para responder às perguntas de monitoramento do PDDE Educação Conectada 2026.", pdf: "2026/05/PIEC26-PDDE-Educacao-Conectada-Apoio-para-responder-as-perguntas-de-Monitoramento-PDDE.pdf" },
      { nome: "Portaria SEB/MEC nº 130/2026", descricao: "Portaria do Ministério da Educação de 9 de abril de 2026, citada nos materiais do PDDE Interativo.", pdf: "2026/05/PORTARIA-SEB_MEC-No-130-DE-9-DE-abril-DE-2026-PORTARIA-SEB_MEC-No-130-DE-9-DE-abril-DE-2026-DOU-Imprensa-Nacional.pdf" },
    ],
  },
  {
    categoria: "Portal de Suporte",
    itens: [
      { nome: "Portal de Suporte da SME", descricao: "Abertura e acompanhamento de chamados de suporte da Secretaria Municipal de Educação.", link: "https://suporte.sme.prefeitura.sp.gov.br/" },
      // O primeiro cadastro no Portal de Suporte e as redefinições de senha (e-mail @edu e @sme, Wi-Fi e assinatura do SEI)
      // são passo a passo de uma tarefa só: em 08/12/2026 viraram Tutoriais (scripts/mover-manuais-para-tutoriais.ts).
    ],
  },
  // Bens Patrimoniais (manual do SBPM, planilha de inventário 2026 e Portaria SF nº 90/2022) entrou na importação de
  // 07/12/2026 e depois foi retirado do site pela gestão: fica fora daqui para não voltar sozinho ao rodar o script.
  {
    categoria: "SUPRI (almoxarifado)",
    itens: [
      { nome: "SUPRI: controle de estoques", descricao: "Manual do módulo de controle de estoques do SUPRI, o Sistema Municipal de Suprimentos.", link: `${ORIGEM}2026/02/Supri-Manual-Modulo-Controle-de-Estoques.docx`, email: "suprisistemas@prefeitura.sp.gov.br" },
      { nome: "SUPRI: requisição automática para distribuição", descricao: "Apostila sobre a requisição automática para distribuição no SUPRI.", link: `${ORIGEM}2026/02/Supri-Apostila-Requisicao-Automatica.docx`, email: "suprisistemas@prefeitura.sp.gov.br" },
      { nome: "SUPRI: nome lógico não cadastrado", descricao: "Apostila sobre como obter um nome lógico de material ainda não cadastrado no SUPRI.", link: `${ORIGEM}2026/02/SUPRI-APOSTILA-OBTENCAO-NOME-LOGICO-NAO-CADASTRADO.docx`, email: "suprisistemas@prefeitura.sp.gov.br" },
      { nome: "Preços praticados de materiais na PMSP", descricao: "Apostila sobre os preços praticados de materiais na Prefeitura, listada entre os materiais do SUPRI. Arquivo grande (mais de 20 MB), aberto no site de origem.", link: `${ORIGEM}2026/02/Manual_COBES.pdf` },
      { nome: "Decreto nº 31.057/1991 (SUPRI)", descricao: "Decreto municipal que trata do SUPRI, o Sistema Municipal de Suprimentos.", link: "https://legislacao.prefeitura.sp.gov.br/leis/decreto-31057-de-19-de-dezembro-de-1991/consolidado" },
    ],
  },
  // --- Acrescentados em 08/12/2026, a partir da mesma wiki: só arquivos sem dados próprios da DRE São Miguel
  // (os modelos de memorando, ofício e ata, o guia de promoção 2026 e parte dos formulários do estágio probatório
  // trazem o cabeçalho, os e-mails ou o fluxo de lá e ficaram de fora).
  {
    categoria: "Evolução funcional",
    itens: [
      { nome: "Requerimento de evolução funcional", descricao: "Planilha de requerimento de evolução funcional dirigido à COGEP/SME, pela Lei nº 15.963/2014 (tempo, títulos ou os dois).", link: `${ORIGEM}2026/01/Requerimento-EVOLUCAO-Comunicado-547.xlsx` },
      { nome: "Guia de remessa de títulos (SIGPEC 2026)", descricao: "Formulário para relacionar os títulos (cursos e eventos) enviados para a evolução funcional, com a declaração do servidor.", link: `${ORIGEM}2026/01/GUIA-DE-REMESSA-SIGPEC-2026.xlsx` },
      { nome: "Guia de remessa de títulos (EOL)", descricao: "Planilha de relação de remessa de títulos e de servidores, usada no envio de documentos para a evolução funcional.", link: `${ORIGEM}2026/01/Guia-de-Remessa-EOL.xlsx` },
      { nome: "Modelos de atestado (comunicado de 2024)", descricao: "Documento editável com os modelos de atestado para fins de evolução funcional.", link: `${ORIGEM}2026/01/Modelos-Comunicado-2024.docx` },
      { nome: "Atestado do Quadro de Apoio (Portaria 3.276/09)", descricao: "Modelo editável do atestado para evolução funcional dos profissionais do Quadro de Apoio à Educação (Anexo II da Portaria SME nº 3.276/09).", link: `${ORIGEM}2026/01/MODELO-3-EQUIPE-DE-APOIO.docx` },
      // Na origem, os nomes dos arquivos não batem com o conteúdo (o arquivo "MODELO-7" traz o modelo 9, e assim por diante):
      // aqui o nome segue o que está escrito dentro de cada PDF.
      { nome: "Modelo 3: atestado para evolução funcional", descricao: "Atestado de projeto pedagógico, trabalhos desenvolvidos e atividades com a comunidade.", pdf: "2026/01/MODELO-3.pdf", pdfNome: "Modelo-3-atestado.pdf" },
      { nome: "Modelo 5: mérito em docência", descricao: "Atestado de mérito em docência para fins de evolução funcional.", pdf: "2026/01/MODELO-5-MERITO-DOCENTE.pdf", pdfNome: "Modelo-5-merito-em-docencia.pdf" },
      { nome: "Modelo 6: projeto de apoio pedagógico", descricao: "Atestado do projeto de apoio pedagógico e do Programa Mais Educação São Paulo para fins de evolução funcional.", pdf: "2026/01/MODELO-6-APOIO-PEDAGOGICO.pdf", pdfNome: "Modelo-6-apoio-pedagogico.pdf" },
      { nome: "Modelo 7: atividade supervisora", descricao: "Atestado de mérito por atividade supervisora para fins de evolução funcional.", pdf: "2026/01/MODELO-11-APRENDER-E-ENSINAR.pdf", pdfNome: "Modelo-7-atividade-supervisora.pdf" },
      { nome: "Modelo 8: atestado para evolução funcional", descricao: "Atestado geral para fins de evolução funcional.", pdf: "2026/01/MODELO-12-PAEE-PPE.pdf", pdfNome: "Modelo-8-atestado.pdf" },
      { nome: "Modelo 9: São Paulo Integral e Formação da Cidade", descricao: "Atestado do trabalho com participantes do São Paulo Integral (SPI) e da Formação da Cidade.", pdf: "2026/01/MODELO-7-ATIVIDADE-SUPERVISORA.pdf", pdfNome: "Modelo-9-SPI-e-Formacao-da-Cidade.pdf" },
      { nome: "Modelo 10: professor orientador de área (POA)", descricao: "Atestado de exercício como professor orientador de área (POA) para fins de evolução funcional.", pdf: "2026/01/MODELO-8-POA.pdf", pdfNome: "Modelo-10-POA.pdf" },
      { nome: "Modelo 11: Programa Aprender e Ensinar", descricao: "Atestado de mérito em docência no ciclo de alfabetização do Programa Aprender e Ensinar.", pdf: "2026/01/MODELO-9-SPI-E-FORMACAO-DA-CIDADE.pdf", pdfNome: "Modelo-11-Aprender-e-Ensinar.pdf" },
      { nome: "Modelo 12: PAEE ou PPE", descricao: "Atestado de exercício como professor de atendimento educacional especializado (PAEE) ou de projeto especializado (PPE).", pdf: "2026/01/MODELO-10-PAEE-PEE.pdf", pdfNome: "Modelo-12-PAEE-PPE.pdf" },
    ],
  },
  {
    categoria: "Estágio probatório",
    itens: [
      { nome: "Anexo I: alteração da CEEP", descricao: "Modelo para pedir a alteração da portaria da Comissão Especial de Estágio Probatório (CEEP), com inclusão ou exclusão de membros.", link: `${ORIGEM}2026/01/Anexo-I-_-Alteracao-da-CEEP.docx` },
      { nome: "Anexo II: alteração da relatoria", descricao: "Modelo para pedir a inclusão ou exclusão de relatores na portaria de relatoria do estágio probatório.", link: `${ORIGEM}2026/01/Anexo-II-_-Alteracao-da-Relatoria.docx` },
      { nome: "Encaminhamento do diretor ao relator", descricao: "Modelo de encaminhamento da avaliação de 10, 20 ou 30 meses, do diretor de escola para o relator.", link: `${ORIGEM}2026/01/Encaminhamento_-Diretor-para-Relator.docx` },
      { nome: "Encaminhamento do relator ao diretor", descricao: "Modelo de encaminhamento do relator ao diretor de escola ao fim de cada ciclo de avaliação.", link: `${ORIGEM}2026/01/Encaminhamento_-Relator-para-o-Diretor.docx` },
      { nome: "Relatório circunstanciado", descricao: "Modelo de relatório para quando o servidor em estágio probatório muda de unidade de lotação ou exercício.", link: `${ORIGEM}2026/01/Relatorio-Circunstanciado.docx` },
      { nome: "Relatório final da CEEP", descricao: "Modelo do relatório final da comissão de estágio probatório sobre o servidor avaliado.", link: `${ORIGEM}2026/01/Relatorio-Final-da-CEEP.docx` },
    ],
  },
  {
    categoria: "Rede Somos",
    itens: [
      { nome: "Rede Somos: apresentação", descricao: "Apresentação da Rede Somos, de cuidado com a saúde mental dos servidores, regulamentada pela Portaria nº 56/SEGES/2023.", pdf: "2026/01/Apresentacao-Rede-SOMOS-DREMP.pdf", pdfNome: "Apresentacao-Rede-Somos.pdf" },
    ],
  },
  {
    categoria: "Tecnologias para Aprendizagem",
    itens: [
      { nome: "Currículo da Cidade: Tecnologias (Fundamental)", descricao: "Currículo da Cidade de Tecnologias para Aprendizagem no Ensino Fundamental. Acervo Digital da SME.", link: "https://acervodigital.sme.prefeitura.sp.gov.br/wp-content/uploads/2021/08/CC-Fund-Tec.pdf" },
      { nome: "Currículo da Cidade: Tecnologias (EJA)", descricao: "Currículo da Cidade de Tecnologias para Aprendizagem na Educação de Jovens e Adultos. Acervo Digital da SME.", link: "https://acervodigital.sme.prefeitura.sp.gov.br/wp-content/uploads/2021/08/CC-EJA-Tecnologias.pdf" },
      { nome: "Orientações didáticas: Tecnologias para Aprendizagem", descricao: "Orientações didáticas do Currículo da Cidade para Tecnologias para Aprendizagem. Acervo Digital da SME.", link: "https://acervodigital.sme.prefeitura.sp.gov.br/wp-content/uploads/2021/08/OD-Tecnologia-.pdf" },
      { nome: "Revista Magistério nº 8: Tecnologias", descricao: "Edição da Revista Magistério dedicada às Tecnologias para Aprendizagem. Acervo Digital da SME.", link: "https://acervodigital.sme.prefeitura.sp.gov.br/wp-content/uploads/2021/07/Revista_Magist_8_TPA-WEB.pdf" },
      { nome: "Uso de tecnologias em contexto de pandemia", descricao: "O que a rede aprendeu com o uso de tecnologias na pandemia e como seguir aprendendo. Acervo Digital da SME.", link: "https://acervodigital.sme.prefeitura.sp.gov.br/wp-content/uploads/2022/07/Uso-de-tecnologias-em-contexto-de-pandemia.pdf" },
      { nome: "Da Informática Educativa à Educação Digital", descricao: "Trajetória das Tecnologias para Aprendizagem na rede municipal (2024). Acervo Digital da SME.", link: "https://acervodigital.sme.prefeitura.sp.gov.br/wp-content/uploads/2024/05/TecnologiasAprendizagem_9maio24.pdf" },
      { nome: "Computação Desplugada (Unicamp)", descricao: "Atividades de computação sem computador, para usar em sala de aula. Site da Unicamp.", link: "https://desplugada.ime.unicamp.br/" },
    ],
  },
  {
    categoria: "Notícias e uso de imagem",
    itens: [
      { nome: "Modelo para escrever uma notícia", descricao: "Modelo editável com título, lide e demais partes de uma notícia sobre um evento ou projeto da escola.", link: `${ORIGEM}2025/05/Modelo_Noticia.docx` },
      { nome: "Termo de autorização de uso de imagem", descricao: "Modelo de termo em que o responsável autoriza fotos e vídeos do estudante e a divulgação da imagem.", link: `${ORIGEM}2025/05/Autorizacao_Uso_de_Imagem.docx` },
      { nome: "Cartilha Creative Commons", descricao: "O que são direito autoral e licenças Creative Commons, e como usar imagens e textos de terceiros.", pdf: "2025/05/CartilhaCCBrasil.pdf" },
    ],
  },
];

/** Baixa o PDF da origem; caracteres especiais do nome (–, @) vão codificados na URL. */
async function baixar(caminho: string) {
  const url = ORIGEM + caminho.split("/").map(encodeURIComponent).join("/");
  const resposta = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${url}`);
  return new Uint8Array(await resposta.arrayBuffer());
}

async function main() {
  const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
  const q = async (sql: string, valores: unknown[] = []) => (await cliente.query(sql, valores)).rows;
  let criados = 0, pulados = 0;
  const falhas: string[] = [];
  try {
    for (const { categoria, itens } of dados) {
      for (const item of itens) {
        const [existe] = await q("SELECT id FROM manuais WHERE lower(nome) = lower($1)", [item.nome]);
        if (existe) { pulados++; continue; }
        let arquivo: string | undefined;
        try {
          const pdf = item.pdf ? { arquivo: (arquivo = await salvarPdf(await baixar(item.pdf))), nome: item.pdfNome ?? decodeURIComponent(item.pdf.split("/").pop()!) } : undefined;
          await salvar(q, { nome: item.nome, categoria, descricao: item.descricao, endereco: item.link ?? "", email: item.email ?? "" }, { pdf });
          criados++;
          console.log(`ok   ${categoria} > ${item.nome}`);
        } catch (erro) {
          await apagarPdf(arquivo);
          falhas.push(`${item.nome}: ${(erro as Error).message}`);
          console.log(`FALHA ${item.nome}: ${(erro as Error).message}`);
        }
      }
    }
  } finally {
    await cliente.end();
  }
  console.log(`\nCriados: ${criados}. Já existiam: ${pulados}. Falhas: ${falhas.length}.`);
  if (falhas.length) process.exitCode = 1;
}

main().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});
