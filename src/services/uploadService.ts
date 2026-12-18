import { localPreview, unavailable } from './listingService';

export const uploadService = {
  async upload(
    file: File,
    progress: (percent: number) => void,
    signal: AbortSignal,
    simulateFailure: boolean,
  ) {
    if (import.meta.env.PROD || !localPreview) throw new Error(unavailable);
    return (await import('./listingMock')).upload(file, progress, signal, simulateFailure);
  },
};
