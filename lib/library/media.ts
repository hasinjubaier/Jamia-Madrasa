export interface RawLibraryItemInput {
  id: string;
  type: string;
  titleBn: string;
  authorOrSpeaker: string;
  thumbnailUrl?: string | null;
  resourceUrl: string;
  metaLabel?: string | null;
  createdAt?: Date | string;
}

export interface KitabPdfItem {
  id: string;
  titleBn: string;
  authorOrSpeaker: string;
  fileSizeLabel: string;
  downloadUrl: string;
}

export interface BayanVideoItem {
  id: string;
  titleBn: string;
  authorOrSpeaker: string;
  youtubeId: string;
  embedUrl: string;
  durationLabel: string;
}

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "youtube-nocookie.com",
]);

/**
 * Strictly extracts a valid 11-character YouTube video ID from allowlisted hosts
 * (`youtube.com`, `youtu.be`, `youtube-nocookie.com`) or direct 11-char IDs.
 * Rejects javascript:, data:, non-YouTube domains, spoofing subdomains, and malformed strings.
 */
export function extractYouTubeVideoId(
  rawUrl: string | null | undefined
): string | null {
  const input = String(rawUrl ?? "").trim();
  if (!input || /[\s<>'"`]/.test(input)) return null;

  if (YOUTUBE_ID_REGEX.test(input)) {
    return input;
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  let candidate: string | null = null;
  if (host === "youtu.be") {
    const parts = parsed.pathname.split("/").filter(Boolean);
    candidate = parts[0] ?? null;
  } else {
    const vParam = parsed.searchParams.get("v");
    if (vParam) {
      candidate = vParam;
    } else {
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live")
      ) {
        candidate = parts[1];
      }
    }
  }

  if (!candidate || !YOUTUBE_ID_REGEX.test(candidate)) {
    return null;
  }

  return candidate;
}

/**
 * Builds a privacy-enhanced `youtube-nocookie.com` embed URL without cookies or external tracking.
 */
export function buildPrivacyEnhancedEmbedUrl(
  videoIdOrUrl: string | null | undefined,
  options?: { autoplay?: boolean }
): string | null {
  const id = extractYouTubeVideoId(videoIdOrUrl);
  if (!id) return null;
  const autoplayParam = options?.autoplay ? "&autoplay=1" : "";
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${autoplayParam}`;
}

export function extractFileSizeLabel(metaLabel?: string | null): string {
  const raw = String(metaLabel ?? "").trim();
  if (!raw) return "PDF";
  const mbMatch = raw.match(/(\d+(?:\.\d+)?\s*(?:MB|KB))/i);
  if (mbMatch) return mbMatch[1].toUpperCase();
  const cleaned = raw.replace(/^PDF\s*[•|:-]\s*/i, "").trim();
  return cleaned || "PDF";
}

export function extractDurationLabel(metaLabel?: string | null): string {
  const raw = String(metaLabel ?? "").trim();
  if (!raw) return "বয়ান";
  const timeMatch = raw.match(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/);
  if (timeMatch) return timeMatch[1];
  const cleaned = raw.replace(/^বয়ান\s*[•|:-]\s*/u, "").trim();
  return cleaned || "বয়ান";
}

export function partitionLibraryItems(items: RawLibraryItemInput[]): {
  kitabs: KitabPdfItem[];
  bayans: BayanVideoItem[];
} {
  const kitabs: KitabPdfItem[] = [];
  const bayans: BayanVideoItem[] = [];

  for (const item of items) {
    if (item.type === "KITAB_PDF") {
      kitabs.push({
        id: String(item.id),
        titleBn: String(item.titleBn),
        authorOrSpeaker: String(item.authorOrSpeaker),
        fileSizeLabel: extractFileSizeLabel(item.metaLabel),
        downloadUrl: `/api/library/${encodeURIComponent(item.id)}/pdf`,
      });
    } else if (item.type === "YOUTUBE_BAYAN") {
      const youtubeId = extractYouTubeVideoId(item.resourceUrl);
      const embedUrl = youtubeId
        ? buildPrivacyEnhancedEmbedUrl(youtubeId, { autoplay: true })
        : null;
      if (youtubeId && embedUrl) {
        bayans.push({
          id: String(item.id),
          titleBn: String(item.titleBn),
          authorOrSpeaker: String(item.authorOrSpeaker),
          youtubeId,
          embedUrl,
          durationLabel: extractDurationLabel(item.metaLabel),
        });
      }
    }
  }

  return { kitabs, bayans };
}
