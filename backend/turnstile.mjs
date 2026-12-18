import { requireLocal } from './local-only.mjs';
import { ensure, RequestError } from './errors.mjs';

// Public dummy credential from Cloudflare's Turnstile testing documentation.
// Never use the dummy challenge timestamp or hostname as real attestations.
export function testTurnstile(request = fetch) {
  requireLocal();
  return async (token) => {
    // The always-pass test credential may even accept arbitrary strings.
    ensure(token === 'XXXX.DUMMY.TOKEN.XXXX', 403, 'Complete verification again.');
    let result;
    try {
      const response = await request('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        signal: AbortSignal.timeout(12000),
        body: new URLSearchParams({ secret: '1x0000000000000000000000000000000AA', response: token }),
      });
      if (!response.ok) throw new Error();
      result = await response.json();
    } catch {
      throw new RequestError(503, 'Turnstile is unavailable. Please retry.');
    }
    ensure(
      result?.success === true && result.hostname === 'example.com',
      403,
      'Verification failed. Please retry.',
    );
  };
}
