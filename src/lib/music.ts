export type SongProvider = "youtube" | "spotify" | "audio";

export type ParsedSong = {
  provider: SongProvider;
  url: string;
  embedUrl: string | null;
};

const AUDIO_EXTENSIONS = /\.(mp3|m4a|aac|wav|ogg|oga|flac)$/i;

function validId(value: string | null) {
  return value && /^[A-Za-z0-9_-]+$/.test(value) ? value : null;
}

export function parseSongUrl(rawUrl: string): ParsedSong {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new Error("Cole um link completo, começando com http:// ou https://.");
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error("Esse tipo de link não é suportado.");
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  let youtubeId: string | null = null;

  if (host === "youtu.be") {
    youtubeId = validId(url.pathname.split("/").filter(Boolean)[0] ?? null);
  } else if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    youtubeId = validId(url.searchParams.get("v"));
    if (!youtubeId && ["embed", "shorts", "live"].includes(parts[0] ?? "")) {
      youtubeId = validId(parts[1] ?? null);
    }
  }

  if (youtubeId) {
    return {
      provider: "youtube",
      url: url.toString(),
      embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}`,
    };
  }

  if (host === "open.spotify.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    const typeIndex = parts.findIndex((part) => ["track", "album", "playlist", "episode"].includes(part));
    const type = typeIndex >= 0 ? parts[typeIndex] : null;
    const id = typeIndex >= 0 ? validId(parts[typeIndex + 1] ?? null) : null;
    if (type && id) {
      return {
        provider: "spotify",
        url: url.toString(),
        embedUrl: `https://open.spotify.com/embed/${type}/${id}`,
      };
    }
  }

  if (AUDIO_EXTENSIONS.test(url.pathname)) {
    return { provider: "audio", url: url.toString(), embedUrl: null };
  }

  throw new Error("Use um link do YouTube, Spotify ou de um arquivo de áudio (MP3, M4A, WAV ou OGG).");
}

export function providerLabel(provider: string) {
  if (provider === "youtube") return "YouTube";
  if (provider === "spotify") return "Spotify";
  return "Áudio";
}
