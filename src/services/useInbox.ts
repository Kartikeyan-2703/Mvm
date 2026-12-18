import { useEffect, useState } from 'react';
import { admin } from './admin';
export interface Summary {
  id: string;
  name: string;
  reference: string;
  source: string;
  city: string;
  listing_title: string;
  created_at: string;
  status: string;
}
export function useInbox() {
  const [items, setItems] = useState<Summary[]>([]);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true,
      seq = 0;
    const update = () => {
      const stamp = ++seq;
      admin<Summary[]>('enquiries')
        .then((rows) => {
          if (live && stamp === seq) {
            setItems(rows);
            setError('');
            setReady(true);
          }
        })
        .catch((e) => {
          if (live && stamp === seq) setError(e.message);
        });
    };
    update();
    window.addEventListener('focus', update);
    const timer = setInterval(update, 60000);
    return () => {
      live = false;
      window.removeEventListener('focus', update);
      clearInterval(timer);
    };
  }, [version]);
  return {
    items,
    error,
    ready,
    count: items.filter((e) => e.status === 'new').length,
    refresh: () => setVersion((v) => v + 1),
  };
}
