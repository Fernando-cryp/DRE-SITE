"use client";

import { useId, useMemo, useState } from "react";
import {
  htmlDaAssinatura, limpar, LINHAS_FIXAS, LOGO_PX, SITE, telefoneDoRamal, textoDaAssinatura, validar,
  type DadosAssinatura,
} from "@/modules/assinatura/modelo";

type Ramal = { setor: string; numeros: string };

/** Copia como HTML; em http (sem a Clipboard API), usa o evento "copy" do navegador, que também leva o HTML. */
async function copiarHtml(html: string, texto: string) {
  if (window.isSecureContext && navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([texto], { type: "text/plain" }),
      })]);
      return true;
    } catch { /* segue para o outro modo */ }
  }
  const aoCopiar = (e: ClipboardEvent) => {
    e.clipboardData?.setData("text/html", html);
    e.clipboardData?.setData("text/plain", texto);
    e.preventDefault();
  };
  document.addEventListener("copy", aoCopiar);
  try { return document.execCommand("copy"); } finally { document.removeEventListener("copy", aoCopiar); }
}

/** Desenha a assinatura (mesmo layout do HTML) num PNG com 3× a resolução, sobre fundo branco. */
async function desenharPng(d: DadosAssinatura, logo: string): Promise<Blob | null> {
  const img = new Image();
  img.src = logo;
  await img.decode();
  const escala = 3;
  const pequeno = 7 * 96 / 72; // 7pt em px
  const grande = 14 * 96 / 72;
  const fontePequena = `${pequeno}px Arial, Helvetica, sans-serif`;
  const fonteGrande = `900 ${grande}px "Arial Black", Arial, sans-serif`;
  type Linha = { texto: string; altura: number; fonte: string; cor?: string; sublinhado?: boolean };
  const linhas: Linha[] = [
    { texto: d.nome, altura: grande * 1.25, fonte: fonteGrande },
    { texto: d.setor ? `${d.cargo} – ${d.setor}` : d.cargo, altura: pequeno * 1.35, fonte: fontePequena },
    { texto: "", altura: 5 * 96 / 72 * 1.35, fonte: fontePequena },
    { texto: d.email, altura: pequeno * 1.35, fonte: fontePequena, sublinhado: true },
    ...(d.telefone ? [{ texto: `Tel.: ${d.telefone}`, altura: pequeno * 1.35, fonte: fontePequena }] : []),
    ...LINHAS_FIXAS.map((t) => ({ texto: t, altura: pequeno * 1.35, fonte: fontePequena })),
    { texto: SITE, altura: pequeno * 1.35, fonte: fontePequena, cor: "#0000FF", sublinhado: true },
  ];
  const medida = document.createElement("canvas").getContext("2d")!;
  const larguraTexto = Math.max(...linhas.map((l) => { medida.font = l.fonte; return medida.measureText(l.texto).width; }));
  const alturaTexto = linhas.reduce((s, l) => s + l.altura, 0) + 4;
  const xTraco = LOGO_PX + 10;
  const xTexto = xTraco + 2 + 8;
  const largura = Math.ceil(xTexto + larguraTexto + 6);
  const altura = Math.ceil(Math.max(alturaTexto, LOGO_PX) + 4);

  const canvas = document.createElement("canvas");
  canvas.width = largura * escala;
  canvas.height = altura * escala;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(escala, escala);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, largura, altura);
  ctx.drawImage(img, 0, (altura - LOGO_PX) / 2, LOGO_PX, LOGO_PX);
  ctx.fillStyle = "#000000";
  ctx.fillRect(xTraco, 2, 2, altura - 4);
  ctx.textBaseline = "middle";
  let y = 4;
  for (const l of linhas) {
    ctx.font = l.fonte;
    ctx.fillStyle = l.cor ?? "#000000";
    const meio = y + l.altura / 2;
    ctx.fillText(l.texto, xTexto, meio);
    if (l.sublinhado && l.texto) ctx.fillRect(xTexto, meio + pequeno * 0.5, ctx.measureText(l.texto).width, 0.75);
    y += l.altura;
  }
  return new Promise((ok) => canvas.toBlob(ok, "image/png"));
}

export function GeradorAssinatura({ logo, ramais, tronco, inicial }: {
  logo: string; ramais: Ramal[]; tronco: string; inicial: { nome: string; email: string; setor: string };
}) {
  const id = useId();
  const [campos, setCampos] = useState<DadosAssinatura>(() => {
    const ramal = ramais.find((r) => r.setor.toLowerCase() === inicial.setor.toLowerCase());
    return { nome: inicial.nome, cargo: "", setor: inicial.setor, email: inicial.email, telefone: ramal ? telefoneDoRamal(ramal.numeros, tronco) : "" };
  });
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const dados = useMemo(() => limpar(campos), [campos]);
  const erros = validar(dados);
  const html = useMemo(() => htmlDaAssinatura(dados, logo), [dados, logo]);

  const mudar = (campo: keyof DadosAssinatura) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const valor = e.target.value;
    setAviso(null);
    setCampos((c) => {
      const novo = { ...c, [campo]: valor };
      if (campo === "setor") {
        const ramal = ramais.find((r) => r.setor.toLowerCase() === valor.trim().toLowerCase());
        const telefone = ramal && telefoneDoRamal(ramal.numeros, tronco);
        if (telefone) novo.telefone = telefone;
      }
      return novo;
    });
  };

  const conferir = () => {
    if (!erros.length) return true;
    setAviso({ tipo: "erro", texto: erros.join(" ") });
    return false;
  };

  const copiar = async () => {
    if (!conferir()) return;
    const ok = await copiarHtml(html, textoDaAssinatura(dados));
    setAviso(ok
      ? { tipo: "ok", texto: "Assinatura copiada. Agora cole no Outlook, como no passo a passo abaixo." }
      : { tipo: "erro", texto: "O navegador não deixou copiar. Use “Baixar imagem” ou selecione a prévia e copie com Ctrl+C." });
  };

  const baixar = async () => {
    if (!conferir()) return;
    const blob = await desenharPng(dados, logo);
    if (!blob) return setAviso({ tipo: "erro", texto: "Não foi possível gerar a imagem." });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "assinatura-email.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setAviso({ tipo: "ok", texto: "Imagem baixada (assinatura-email.png)." });
  };

  return (
    <div className="colunas assinatura-grade">
      <form className="formulario painel" onSubmit={(e) => { e.preventDefault(); copiar(); }}>
        <h2>Seus dados</h2>
        <label>Nome completo<input value={campos.nome} onChange={mudar("nome")} maxLength={80} required autoComplete="name" /></label>
        <label>Cargo<input value={campos.cargo} onChange={mudar("cargo")} maxLength={80} required placeholder="Ex.: assistente técnico educacional-I" /></label>
        <label>Setor<input value={campos.setor} onChange={mudar("setor")} maxLength={80} list={`${id}-setores`} placeholder="Ex.: NTIC" /></label>
        <datalist id={`${id}-setores`}>{ramais.map((r) => <option key={r.setor} value={r.setor} />)}</datalist>
        <label>E-mail<input type="email" value={campos.email} onChange={mudar("email")} maxLength={120} required autoComplete="email" /></label>
        <label>Telefone<input value={campos.telefone} onChange={mudar("telefone")} maxLength={30} inputMode="tel" placeholder="Ex.: 11 3397-6800" aria-describedby={`${id}-dica-tel`} /></label>
        <p id={`${id}-dica-tel`} className="dica-campo">Ao escolher um setor da lista, o telefone vem dos Ramais. Confira antes de copiar.</p>
      </form>

      <section className="painel assinatura-previa-painel" aria-labelledby={`${id}-previa`}>
        <h2 id={`${id}-previa`}>Prévia</h2>
        <div className="assinatura-previa" dangerouslySetInnerHTML={{ __html: html }} />
        <p className="acoes-editor">
          <button type="button" className="botao" onClick={copiar}>Copiar assinatura</button>
          <button type="button" className="botao botao-claro" onClick={baixar}>Baixar imagem</button>
        </p>
        <div role="status">{aviso && <p className={`aviso ${aviso.tipo === "ok" ? "aviso-ok" : "aviso-erro"}`}>{aviso.texto}</p>}</div>

        <h3>Como colar no Outlook</h3>
        <ol className="passos">
          <li>Clique em <strong>Copiar assinatura</strong>.</li>
          <li>No Outlook, abra <strong>Configurações</strong> (engrenagem) → <strong>Contas</strong> → <strong>Assinaturas</strong>.</li>
          <li>Crie uma assinatura nova (ou apague o conteúdo da antiga) e cole com <strong>Ctrl+V</strong>.</li>
          <li>Escolha essa assinatura para mensagens novas e respostas e clique em <strong>Salvar</strong>.</li>
          <li>Mande um e-mail de teste para você mesmo e confira se o logo aparece.</li>
        </ol>
        <p>Se o logo não aparecer, use <strong>Baixar imagem</strong> e insira o arquivo na caixa de assinatura pelo botão de imagem do Outlook.</p>
      </section>
    </div>
  );
}
