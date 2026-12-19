export const localListing =
  import.meta.env.DEV &&
  import.meta.env.LOCAL_LISTING_API === true &&
  ['localhost', '127.0.0.1'].includes(location.hostname);
export const unavailable =
  'The listing API is unavailable. Your vehicle has not been submitted. Please contact Moveon for help.';

export async function post<T>(path: string, body: unknown, session?: string, key?: string): Promise<T> {
  if (!localListing) throw new Error(unavailable);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session) headers.Authorization = 'Bearer ' + session;
  if (key) headers['Idempotency-Key'] = key;
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90000),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error(unavailable);
  const result = await response.json();
  if (!response.ok) {
    const field = result.fields && Object.keys(result.fields)[0];
    throw new Error(field ? field + ' — ' + result.fields[field] : result.message || unavailable);
  }
  return result;
}

interface Turnstile {
  render(
    el: HTMLElement,
    params: {
      sitekey: string;
      action: string;
      callback: (token: string) => void;
      'error-callback': () => void;
    },
  ): string;
  remove(id: string): void;
}
let loading: Promise<Turnstile> | undefined;
function widget() {
  if (!loading) {
    loading = new Promise<Turnstile>((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => {
        script.remove();
        loading = undefined;
        reject(new Error('Turnstile could not load. Check your connection and retry.'));
      };
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onerror = fail;
      script.onload = () => {
        const api = (window as Window & { turnstile?: Turnstile }).turnstile;
        if (api) resolve(api);
        else fail();
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

// Each call creates and disposes its own invisible test challenge. Never cache responses.
export async function challenge(action: 'upload_session' | 'submit_listing' | 'customer_enquiry') {
  if (!localListing) throw new Error(unavailable);
  const api = await widget();
  const host = document.createElement('div');
  document.body.appendChild(host);
  let id: string | undefined;
  let timeout: number | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const failed = () => reject(new Error('Verification failed. Please retry.'));
      timeout = window.setTimeout(failed, 30000);
      id = api.render(host, {
        sitekey: '1x00000000000000000000BB',
        action,
        callback: resolve,
        'error-callback': failed,
      });
    });
  } finally {
    clearTimeout(timeout);
    if (id) api.remove(id);
    host.remove();
  }
}
