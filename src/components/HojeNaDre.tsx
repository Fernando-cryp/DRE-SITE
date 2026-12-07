import Link from "next/link";
import { diaUtil, FUNCIONAMENTO, porExtenso } from "@/modules/auditorio/calendario";
import type { Noticia } from "@/modules/noticias/servico";
import { enderecoDaNoticia } from "./Noticia";

/** Situação do auditório no dia: fechado no fim de semana, livre no horário da DRE ou quantas reservas tem. */
export const situacaoDoAuditorio = (reservas: number, dia: string) =>
  !diaUtil(dia) ? "Fechado (fim de semana)"
  : reservas === 0 ? `Livre ${FUNCIONAMENTO.horas}`
  : `${reservas} ${reservas === 1 ? "reserva confirmada" : "reservas confirmadas"}`;

/**
 * Faixa "Hoje na DRE" no fim da abertura da página inicial: o dia, a agenda do auditório, a notícia mais recente
 * e o telefone geral. Só dados reais: o que não carregou (ou não existe) fica de fora.
 */
export function HojeNaDre({ dia, reservasHoje, ultima, telefone }: {
  dia: string; reservasHoje: number | undefined; ultima: Noticia | undefined; telefone: string;
}) {
  const data = porExtenso(dia, { weekday: "long", day: "numeric", month: "long" });
  return (
    <section className="hoje" aria-label="Hoje na DRE">
      <dl className="faixa hoje-lista">
        <div className="hoje-item">
          <dt>Hoje na DRE</dt>
          <dd className="hoje-data"><time dateTime={dia}>{data.charAt(0).toUpperCase() + data.slice(1)}</time></dd>
        </div>
        {reservasHoje !== undefined && (
          <div className="hoje-item">
            <dt>Auditório</dt>
            <dd><Link href="/auditorio" className={reservasHoje === 0 && diaUtil(dia) ? "hoje-livre" : undefined}>{situacaoDoAuditorio(reservasHoje, dia)}</Link></dd>
          </div>
        )}
        {ultima && (
          <div className="hoje-item hoje-noticia">
            <dt>Última notícia</dt>
            <dd><Link href={enderecoDaNoticia(ultima)}>{ultima.titulo}</Link></dd>
          </div>
        )}
        {telefone && (
          <div className="hoje-item">
            <dt>Telefone geral</dt>
            <dd className="hoje-tel">{telefone}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
