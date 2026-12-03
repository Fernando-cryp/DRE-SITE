/** Extrai o código do vídeo. Só aceita endereços do YouTube; devolve null se não for um. */
export function idDoYoutube(endereco: string): string | null {
  const texto = endereco.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`);
  } catch {
    return null;
  }
  const site = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
  const partes = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined = null;
  if (site === "youtu.be") id = partes[0];
  else if (site === "youtube.com" || site === "youtube-nocookie.com") {
    if (partes[0] === "watch") id = url.searchParams.get("v");
    else if (["embed", "shorts", "live"].includes(partes[0] ?? "")) id = partes[1];
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}
