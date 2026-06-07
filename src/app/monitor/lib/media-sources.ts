export interface LiveChannel {
  id: string;
  name: string;
  icon: string;
  videoId: string;
  region: string;
}

export interface LiveWebcam {
  id: string;
  label: string;
  videoId: string;
  location: string;
}

export const NEWS_CHANNELS: LiveChannel[] = [
  { id: "abc", name: "ABC News Live", icon: "ABC", videoId: "iipR5yUp36o", region: "Public live news" },
  { id: "fox-live", name: "LiveNOW from FOX", icon: "FOX", videoId: "C96oohpWBGw", region: "Public live news" },
  { id: "sky", name: "Sky News", icon: "SKY", videoId: "YDvsBbKfLPA", region: "Public live news" },
  { id: "aje", name: "Al Jazeera English", icon: "AJE", videoId: "gCNeDWCI0vo", region: "Public live news" },
];

export const WEBCAMS: LiveWebcam[] = [
  { id: "global", label: "GLOBAL", videoId: "QliL4CGc7iY", location: "Global live feed" },
  { id: "americas", label: "AMER", videoId: "iipR5yUp36o", location: "Americas live feed" },
  { id: "europe", label: "EUROPE", videoId: "YDvsBbKfLPA", location: "Europe live feed" },
  { id: "world", label: "WORLD", videoId: "vfszY1JYbMc", location: "World live feed" },
];

export function buildYouTubeLiveEmbedUrl(videoId: string): string {
  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
  });

  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}
