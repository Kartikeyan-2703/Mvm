import { useEffect, useState } from 'react';
import type { Vehicle } from '../data/marketplaceData';
import { human, money } from './admin';

interface Published {
  unavailable: boolean;
  next_available_date?: string | null;
  featured: number | null;
  id: string;
  title: string;
  category: 'truck' | 'cart' | 'trailer';
  city: string;
  summary: string;
  description: string;
  length: number;
  width: number;
  height: number;
  dimension_unit: string;
  condition: string;
  equipment: string[];
  photos: string[];
  power_sources: string[];
  water: boolean;
  electrical: boolean;
  event_use: boolean;
  business_use: boolean;
  availability: string;
  available_from: string | null;
  deposit_paise: number;
  prices: {
    period: 'daily' | 'weekly' | 'monthly' | 'event';
    quoteRequired: boolean;
    customerPaise: number | null;
  }[];
}
export interface Rental extends Vehicle {
  featured: number | null;
  availableFromDate: string;
  nextAvailableDate: string | null;
  headline: string;
  priceLabels: Record<string, string>;
}
function formatShortDate(iso: string) {
  return new Date(iso + 'T00:00:00+05:30').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}
function adapt(v: Published, index: number): Rental {
  const gallery = v.photos.map((key) => ({ src: '/api/vehicles/photos/' + key, alt: v.title }));
  const prices: Record<string, number> = {},
    priceLabels: Record<string, string> = {};
  const units = { daily: 'day', weekly: 'week', monthly: 'month', event: 'event' };
  for (const p of v.prices) {
    const value = p.quoteRequired ? null : p.customerPaise;
    if (value !== null) prices[p.period] = value / 100;
    priceLabels[p.period] = value == null ? 'On request' : money(value);
  }
  const first = v.prices.find((p) => p.customerPaise != null);
  const headline = first ? priceLabels[first.period] + '/' + units[first.period] : 'Price on request';
  const durations = v.prices.map((p) => human(p.period)) as Vehicle['durations'];
  return {
    id: v.id,
    featured: v.featured,
    title: v.title,
    city: v.city,
    type:
      ({ truck: 'Food Truck', cart: 'Food Cart', trailer: 'Food Trailer' } as const)[v.category] ??
      v.category,
    headline,
    priceLabels,
    locationDetail: v.city,
    overview: v.description,
    highlights: v.summary,
    condition: human(v.condition),
    daily: prices.daily ?? NaN,
    weekly: prices.weekly ?? NaN,
    monthly: prices.monthly ?? NaN,
    deposit: Number(v.deposit_paise) / 100,
    image: gallery[0]?.src,
    gallery,
    status: 'Verified',
    generator: v.power_sources.includes('generator'),
    water: v.water,
    electrical: v.electrical,
    chiller: v.equipment.includes('chiller'),
    eventReady: v.event_use,
    durations,
    preferredDurations: durations,
    addedOrder: -index,
    dimensions: [v.length, v.width, v.height].join(' × ') + ' ' + v.dimension_unit,
    suitableBusiness:
      [v.event_use && 'Events', v.business_use && 'Business'].filter(Boolean).join(', ') || 'Ask Moveon',
    availableFrom: v.unavailable
      ? v.next_available_date
        ? 'Unavailable today · Next available ' + formatShortDate(v.next_available_date)
        : 'Unavailable today · Next dates on request'
      : v.available_from?.slice(0, 10) || human(v.availability),
    availableFromDate: v.available_from?.slice(0, 10) || '',
    nextAvailableDate: v.next_available_date ?? null,
    specs: v.equipment.map((k) => ({ title: human(k), icon: 'check_circle', description: 'Included' })),
  };
}

export function useCatalogue() {
  const [items, setItems] = useState<Rental[]>([]);
  const [message, setMessage] = useState('Loading rentals…');
  useEffect(() => {
    let controller: AbortController;
    async function load() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        if (!import.meta.env.LOCAL_LISTING_API) {
          setMessage('No verified rentals are available yet.');
          return;
        }
        const res = await fetch('/api/vehicles', { signal, cache: 'no-store' });
        if (!res.ok) throw Error();
        const list: Published[] = await res.json();
        if (signal.aborted) return;
        setItems(list.map(adapt));
        setMessage(list.length ? '' : 'No verified rentals are available yet.');
      } catch {
        if (!signal.aborted) {
          setItems([]);
          setMessage('Unable to load rentals. Refresh to retry.');
        }
      }
    }
    void load();
    window.addEventListener('focus', load);
    return () => {
      controller.abort();
      window.removeEventListener('focus', load);
    };
  }, []);
  return { items, message };
}
