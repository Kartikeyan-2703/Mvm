import { useEffect, useState } from 'react';
interface Directory {
  cities: { name: string; state: string; active: boolean; accepts: string; description: string }[];
  options: { group: string; name: string; label?: string; visible: string }[];
  labels?: Record<string, string>;
  content: Record<string, { text: string; image: string; effective: string }>;
  contact: Record<string, string>;
  minPhotos: number;
  maxPhotos: number;
  fileMB: number;
}
export async function directory(): Promise<Directory | undefined> {
  if (!import.meta.env.LOCAL_LISTING_API) return;
  const result = await fetch('/api/directory', { cache: 'no-store' });
  if (!result.ok) throw Error('Unable to load marketplace settings.');
  return result.json();
}
export function useDirectory() {
  const [value, setValue] = useState<Directory>();
  useEffect(() => {
    let live = true;
    const refresh = () =>
      directory()
        .then((v) => {
          if (live) setValue(v);
        })
        .catch(() => {});
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      live = false;
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return value;
}
