/**
 * Esqueleto exibido enquanto a página carrega.
 * Usado só em rotas sem notFound()/redirect(): um loading.tsx inicia o streaming com status 200,
 * o que impediria respostas 404 e redirecionamentos reais nas rotas abaixo dele.
 */
export function Carregando() {
  return (
    <div className="faixa secao" role="status" aria-live="polite">
      <div className="esqueleto" aria-hidden="true">
        <span /><span /><span /><span /><span />
      </div>
      <p className="oculto">Carregando…</p>
    </div>
  );
}
