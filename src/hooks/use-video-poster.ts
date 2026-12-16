import { useEffect, useState } from "react";

/** Captura um quadro do vídeo para navegadores móveis que não exibem a prévia sozinhos. */
export function useVideoPoster(src: string | null | undefined, enabled = true) {
  const [poster, setPoster] = useState<string | null>(null);

  useEffect(() => {
    setPoster(null);
    if (!enabled || !src) return;

    let active = true;
    let captured = false;
    const video = document.createElement("video");
    const canvas = document.createElement("canvas");

    const capture = () => {
      if (!active || captured || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
      try {
        const scale = Math.min(1, 720 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        const context = canvas.getContext("2d");
        if (!context) return;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = canvas.toDataURL("image/jpeg", 0.82);
        captured = true;
        setPoster(image);
      } catch {
        // O vídeo com o primeiro quadro continua como alternativa se o canvas for bloqueado.
      }
    };

    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.addEventListener("loadeddata", capture);
    video.addEventListener("seeked", capture);
    video.src = `${src}#t=0.1`;
    video.load();

    return () => {
      active = false;
      video.removeEventListener("loadeddata", capture);
      video.removeEventListener("seeked", capture);
      video.removeAttribute("src");
      video.load();
    };
  }, [enabled, src]);

  return poster;
}
