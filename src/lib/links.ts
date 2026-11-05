import { useMMKVObject } from 'react-native-mmkv';
import { createMMKV } from 'react-native-mmkv';

export type QuickLink = { id: string; title: string; url: string };

export const storage = createMMKV({ id: 'exploud' });
const KEY = 'quick-links';

export function useQuickLinks() {
  const [links = [], setLinks] = useMMKVObject<QuickLink[]>(KEY, storage);

  return {
    links,
    get: (id: string) => links.find((l) => l.id === id),
    save: (link: QuickLink) =>
      setLinks(links.some((l) => l.id === link.id) ? links.map((l) => (l.id === link.id ? link : l)) : [...links, link]),
    remove: (id: string) => setLinks(links.filter((l) => l.id !== id)),
  };
}

/** Adds https:// when missing and checks the result parses. Returns null for an invalid URL. */
export function normalizeUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function hostOf(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
