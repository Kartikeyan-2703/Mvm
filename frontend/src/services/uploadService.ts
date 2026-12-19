import { challenge, post } from './listingApi';

function put(url: string, file: File, progress: (value: number) => void, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.timeout = 90000;
    xhr.upload.onprogress = (e) => progress(Math.round((95 * e.loaded) / file.size));
    const failed = () => reject(new Error('Upload failed. Please retry.'));
    xhr.onerror = xhr.ontimeout = xhr.onabort = failed;
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : failed());
    xhr.onloadend = () => signal.removeEventListener('abort', abort);
    signal.addEventListener('abort', abort, { once: true });
    xhr.send(file);
  });
}

export const uploadService = {
  // One in-memory session per mounted form, including simultaneous file selections.
  createSession() {
    let pending: Promise<string> | undefined;
    return () => {
      pending ??= challenge('upload_session')
        .then((turnstile) => post<{ session: string }>('upload-sessions', { turnstile }))
        .then((result) => result.session)
        .catch((error) => {
          pending = undefined;
          throw error;
        });
      return pending;
    };
  },
  async upload(
    getSession: () => Promise<string>,
    kind: 'photos' | 'documents',
    file: File,
    progress: (percent: number) => void,
    signal: AbortSignal,
  ) {
    const token = await getSession();
    signal.throwIfAborted();
    const slot = await post<{ id: string; url: string }>(
      'uploads/presign',
      { kind, name: file.name, type: file.type, size: file.size },
      token,
    );
    await put(slot.url, file, progress, signal);
    signal.throwIfAborted();
    const result = await post<{ id: string }>('uploads/verify', { id: slot.id }, token);
    progress(100);
    return result;
  },
};
