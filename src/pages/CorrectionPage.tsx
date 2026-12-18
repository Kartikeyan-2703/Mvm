import { useEffect, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { listingService, type Correction } from '../services/listingService';
import { Navbar } from '../components/Navbar';
import { Wizard } from '../components/listing/Wizard';
import type { Answers } from '../components/listing/model';
import type { Attachment } from '../components/listing/attachments';
import '../components/listing/listing.css';

function prefill(edit: Correction) {
  const answers: Answers = {};
  for (const group of ['owner', 'vehicle', 'rates'] as const) {
    for (const [name, value] of Object.entries(edit[group])) {
      const path = group + '.' + name;
      if (path === 'rates.event' && value === 'quote') answers.quote = 'yes';
      else if (Array.isArray(value)) answers[path] = value;
      else if (typeof value === 'boolean') answers[path] = value ? 'yes' : 'no';
      else if (group === 'rates' || name.endsWith('_paise')) answers[path] = String(Number(value) / 100);
      else answers[path] = String(value);
    }
  }
  return answers;
}

export function CorrectionPage() {
  const { id = '' } = useParams();
  const { hash } = useLocation();
  return <PrivateForm key={id + hash} id={id} token={hash.slice(1)} />;
}
function PrivateForm({ id, token }: { id: string; token: string }) {
  const [draft, setDraft] = useState<{ edit: Correction; files: Attachment[] }>();
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const urls: string[] = [];
    async function load() {
      if (!/^[a-f0-9-]{36}$/.test(id) || !/^([a-f0-9]{64})$/.test(token))
        throw Error('Incomplete private link. Ask Moveon for a new link.');
      const edit = await listingService.open({ id, token });
      const files: Attachment[] = [];
      for (const kind of ['photos', 'documents'] as const) {
        for (const file of edit[kind]) {
          controller.signal.throwIfAborted();
          const image =
            kind === 'photos' ? await listingService.photo(edit, file.uploadId, controller.signal) : null;
          controller.signal.throwIfAborted();
          const url = image ? URL.createObjectURL(image) : '';
          if (url) urls.push(url);
          files.push({
            id: file.uploadId,
            uploadId: file.uploadId,
            kind,
            existing: true,
            file,
            url,
            cover: file.cover,
            document_type: file.document_type ?? '',
            expiry: file.expiry ?? '',
            percent: 100,
          });
        }
      }
      if (!controller.signal.aborted) setDraft({ edit, files });
    }
    load().catch((e) => {
      if (!controller.signal.aborted) setError(e.message);
    });
    return () => {
      controller.abort();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [id, token]);
  return (
    <>
      <Navbar activeSection="list" />
      <main className="lv min-h-screen bg-surface-low px-4 py-8 font-body">
        <div className="max-w-4xl mx-auto">
          {error ? (
            <section role="alert" className="bg-white rounded-xl p-6">
              <h2>Unable to open this request</h2>
              <p className="my-4">{error}</p>
              <Link to="/contact" className="text-primary font-bold">
                Contact Moveon →
              </Link>
            </section>
          ) : !draft ? (
            <p role="status">Loading your private submission…</p>
          ) : (
            <>
              <header className="mb-6">
                <span className="text-label-sm uppercase tracking-wider font-bold text-primary">
                  Private correction · {draft.edit.reference}
                </span>
                <h1 className="text-3xl my-3">Update your listing</h1>
                <div className="bg-white rounded-xl border border-outline-variant border-l-4 border-l-primary px-5 py-4">
                  <strong className="text-primary">Requested by Moveon</strong>
                  <p className="break-words whitespace-pre-wrap">{draft.edit.reason}</p>
                </div>
              </header>
              <Wizard edit={draft.edit} initialAnswers={prefill(draft.edit)} initialFiles={draft.files} />
            </>
          )}
        </div>
      </main>
    </>
  );
}
