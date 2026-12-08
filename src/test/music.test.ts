import { describe, expect, it } from "vitest";
import { parseSongUrl } from "@/lib/music";

describe("links da trilha sonora", () => {
  it("cria um player interno para links do YouTube", () => {
    expect(parseSongUrl("https://youtu.be/dQw4w9WgXcQ")).toMatchObject({
      provider: "youtube",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
  });

  it("cria um player interno para faixas do Spotify", () => {
    expect(parseSongUrl("https://open.spotify.com/intl-pt/track/4cOdK2wGLETKBW3PvgPWqT")).toMatchObject({
      provider: "spotify",
      embedUrl: "https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT",
    });
  });

  it("aceita um arquivo MP3 direto", () => {
    expect(parseSongUrl("https://example.com/nossa-musica.mp3").provider).toBe("audio");
  });

  it("recusa um site comum que não pode ser tocado como música", () => {
    expect(() => parseSongUrl("https://example.com/pagina")).toThrow("Use um link do YouTube");
  });
});
