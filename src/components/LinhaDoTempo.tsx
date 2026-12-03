import { linhaDoTempo } from "@/modules/auditorio/calendario";

/**
 * Faixa visual com os horários ocupados do dia. É só ilustração (aria-hidden):
 * a lista logo abaixo traz os mesmos horários em texto.
 */
export function LinhaDoTempo({ reservas }: { reservas: { id: number; inicio: string; fim: string }[] }) {
  const { inicio, fim, marcas, blocos } = linhaDoTempo(reservas);
  const posicao = (hora: number) => `${((hora - inicio) / (fim - inicio)) * 100}%`;
  return (
    <div className="linha-tempo" aria-hidden="true">
      <div className="linha-tempo-trilho">
        {blocos.map((b, i) => (
          <span key={reservas[i]!.id} className="linha-tempo-bloco" style={{ left: `${b.esquerda}%`, width: `${b.largura}%` }} />
        ))}
      </div>
      <div className="linha-tempo-marcas">
        {marcas.map((h) => <span key={h} style={{ left: posicao(h) }}>{h}h</span>)}
      </div>
    </div>
  );
}
