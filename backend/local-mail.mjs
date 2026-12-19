import { requireLocal } from './local-only.mjs';
import { ensure } from './errors.mjs';

// Local delivery is an append-only preview. No network calls or attachments.
export async function recordMail(q, config, event, retry = false) {
  requireLocal();
  const recipients = config.recipients || '';
  const addresses = recipients.split(',').map((value) => value.trim());
  const failure =
    recipients && addresses.some((address) => !/^\S+@\S+\.\S+$/.test(address))
      ? 'Invalid recipient address'
      : null;
  const message = (config.template || 'Moveon · {section} · {reference} · {status}')
    .replaceAll('{section}', event.section)
    .replaceAll('{reference}', event.reference || '')
    .replaceAll('{status}', event.status || event.action);
  const attempt = Number(event.attempt || 0) + 1;
  if (retry) ensure(event.failure, 409, 'Only failed deliveries can be retried.');
  await q(
    'INSERT INTO moveon.delivery_log(event,attempt,recipients,message,status,failure) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING',
    event.id,
    attempt,
    recipients,
    message,
    'Not sent',
    failure,
  );
  return { attempt, message, status: 'Not sent', failure };
}
