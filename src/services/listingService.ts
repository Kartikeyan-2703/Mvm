import { loadCitiesForIndianState } from './locationService';
import { challenge, post } from './listingApi';

export const listingService = {
  cities: () => loadCitiesForIndianState('TN', 'Tamil Nadu'),
  async submit(data: unknown, key: string, session: string) {
    const turnstile = await challenge('submit_listing');
    const result = await post<{ reference: string }>('listings', { data, turnstile }, session, key);
    if (typeof result.reference !== 'string' || !/^MOV-LST-\d+$/.test(result.reference)) {
      throw new Error('No submission reference received. Retry to check your request.');
    }
    return result.reference;
  },
};
