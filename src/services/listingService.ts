import { validateSubmission, type ListingRules } from '../../shared/listingValidation';
import { loadCitiesForIndianState } from './locationService';

// Phase 2 will supply the authenticated upload session and submission adapters.
// Vite strips the development import and the mock implementation from builds.
export const localPreview =
  import.meta.env.DEV && !!import.meta.hot && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
export const unavailable =
  'The listing API is not configured. Uploads and submissions are unavailable. Your listing has not been sent.';

export const listingService = {
  cities: () => loadCitiesForIndianState('TN', 'Tamil Nadu'),
  async submit(payload: unknown, key: string, rules: ListingRules) {
    if (import.meta.env.PROD || !localPreview) throw new Error(unavailable);
    if (Object.keys(validateSubmission(payload, rules)).length)
      throw new Error('Check the highlighted fields.');
    return (await import('./listingMock')).submit(key);
  },
};
