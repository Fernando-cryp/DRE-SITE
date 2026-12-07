/**
 * Player do YouTube dentro da própria página: o vídeo toca aqui, sem abrir o YouTube.
 * `loading="lazy"` adia o carregamento até o player chegar perto da tela, e o domínio
 * youtube-nocookie.com não grava cookies de rastreamento antes de a pessoa dar o play.
 */
export function VideoYoutube({ id, titulo }: { id: string; titulo: string }) {
  return (
    <iframe
      className="video"
      src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
      title={`Vídeo: ${titulo}`}
      loading="lazy"
      allow="encrypted-media; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
