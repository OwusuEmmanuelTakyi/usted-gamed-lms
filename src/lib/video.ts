// Extract a YouTube video ID only from supported, secure YouTube URLs.
export function getYouTubeVideoId(value: string): string | null {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:") {
    return null;
  }

  const host = url.hostname.toLowerCase();
  const pathParts = url.pathname.split("/").filter(Boolean);
  let videoId: string | null = null;

  if (
    host === "youtube.com" ||
    host === "www.youtube.com" ||
    host === "m.youtube.com"
  ) {
    if (url.pathname === "/watch") {
      videoId = url.searchParams.get("v");
    } else if (pathParts[0] === "embed" && pathParts.length === 2) {
      videoId = pathParts[1] ?? null;
    }
  } else if (
    host === "youtu.be" ||
    host === "www.youtu.be"
  ) {
    videoId = pathParts.length === 1 ? (pathParts[0] ?? null) : null;
  }

  return videoId && /^[A-Za-z0-9_-]+$/.test(videoId) ? videoId : null;
}

export function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}
