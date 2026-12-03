import { TRONCO } from "../modules/ramais/servico.ts";

/**
 * Dados oficiais exibidos no portal (cabeçalho, rodapé, suporte e metadados).
 * Preencha somente com informações confirmadas pela DRE. Campos vazios não aparecem em nenhuma página.
 */
export const instituicao = {
  sigla: "DRE Pirituba/Jaraguá",
  nome: "Diretoria Regional de Educação Pirituba/Jaraguá",
  vinculo: "Prefeitura de São Paulo",
  telefone: TRONCO,
  endereco: "",
  horario: "",
  email: "",
  suporte: {
    /** E-mail da equipe de TIC. */
    email: "",
    /** Endereço (https://...) do sistema de chamados, se houver. */
    chamados: "",
    horario: "",
  },
  /** Ex.: [{ nome: "Instagram", url: "https://..." }] */
  redes: [] as { nome: string; url: string }[],
};
