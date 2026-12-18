import { useState } from 'react';
import type { Detail } from '../services/admin';

type Props = { detail: Detail; save: (action: string, extra?: Record<string, unknown>) => void };

export function RequestAccess({ detail, save }: Props) {
  const { listing, editToken, history, hasDocuments } = detail;
  const [feedback, setFeedback] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const ratesOnly = ['approved', 'published', 'inactive'].includes(listing.status);
  const reason = ratesOnly
    ? 'Please review and correct your owner rates.'
    : history.find((entry) => entry.action.endsWith('more_info_required'))?.note;
  const link = location.origin + '/list-vehicle/edit/' + listing.id + '#' + editToken;
  const message = `Hello, Moveon Motors requests an update for ${listing.reference}.\n\n${reason}\n\nPlease update your submission using this private link within seven days. Keep it confidential.\n${link}`;
  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(label + ' copied.');
    } catch {
      setFeedback('Clipboard access unavailable. Select the text and copy manually.');
    }
  }
  if (ratesOnly || listing.status === 'more_info_required')
    return (
      <section className="rq-box mb-5">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <h2>{ratesOnly ? 'Private rate correction' : 'Private edit link'}</h2>
          <span className="rq-chip">Valid for 7 days</span>
        </div>
        {editToken ? (
          <div className="grid lg:grid-cols-2 gap-6 mt-4">
            <div>
              <label>
                Owner link
                <input readOnly value={link} onFocus={(e) => e.target.select()} />
              </label>
              <p>Copy before leaving this screen. Only the owner should receive this link.</p>
              <button className="solid mt-3" onClick={() => copy(link, 'Link')}>
                Copy link
              </button>
              <p>Local preview only. This link works on this computer.</p>
            </div>
            <div>
              <label>
                WhatsApp message
                <textarea rows={9} readOnly value={message} onFocus={(e) => e.target.select()} />
              </label>
              <button onClick={() => copy(message, 'WhatsApp message')}>Copy WhatsApp message</button>
            </div>
          </div>
        ) : (
          <p>
            {ratesOnly
              ? 'The owner can correct their rates only. Public prices stay unchanged until you save pricing.'
              : 'For privacy the original link cannot be shown again. Create a replacement if needed.'}
          </p>
        )}
        <strong role="status">{feedback}</strong>
        <div className="flex flex-wrap justify-between gap-3 mt-4 pt-3 border-t items-center">
          <p>Nothing is sent automatically. A replacement cancels the previous link.</p>
          <button
            onClick={() => {
              if (confirm('Cancel the old link and create a new one?'))
                save(ratesOnly ? 'rate_link' : 'renew_link');
            }}
          >
            {ratesOnly ? 'Create rate correction link' : 'Create replacement link'}
          </button>
        </div>
      </section>
    );
  if (!hasDocuments || !['archived', 'rejected'].includes(listing.status)) return null;
  return (
    <section className="rq-box mb-5">
      <h2>Delete private documents</h2>
      <p>This permanently removes all documents, including replaced versions. Photos are kept.</p>
      <div className="flex gap-4 flex-wrap items-center mt-3">
        <label>
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} /> No
          rental deal is open
        </label>
        <button
          disabled={!confirmed}
          onClick={() => {
            if (confirm('Permanently delete all documents for ' + listing.reference + '?'))
              save('delete_documents', { confirmed });
          }}
        >
          Delete documents
        </button>
      </div>
    </section>
  );
}
