import { useState, useEffect } from 'react';
import { admin } from '../services/admin';
import { useDirectory } from '../services/directory';
import { listingService, type Correction } from '../services/listingService';
import { Fields } from './listing/Fields';
import { Uploads } from './listing/Uploads';
import { metadata, useAttachments, type Attachment } from './listing/attachments';
import { answersWithDefaults, sections, normalize, prefill } from './listing/model';

export function VehicleEditor({ id, done }: { id: string; done: () => void }) {
  const [data, setData] = useState<Correction>();
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    admin<Correction>('specifications/' + id)
      .then((r) => {
        if (live) setData(r);
      })
      .catch((e) => setError(e.message));
    return () => {
      live = false;
    };
  }, [id]);
  return data ? <Editor id={id} data={data} done={done} /> : <p>{error || 'Loading vehicle…'}</p>;
}
function Editor({ id, data, done }: { id: string; data: Correction; done: () => void }) {
  const dir = useDirectory();
  const [raw, setRaw] = useState(() => prefill(data));
  const [cities, setCities] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    listingService
      .cities()
      .then((c) => setCities(c.map((x) => x.name)))
      .catch(() => setCities([]));
  }, []);
  const items: Attachment[] = [];
  for (const kind of ['photos', 'documents'] as const)
    for (const file of data[kind])
      items.push({
        kind,
        id: file.uploadId,
        uploadId: file.uploadId,
        existing: true,
        file,
        url: kind === 'photos' ? '/api/admin/photos/' + file.uploadId : '',
        cover: file.cover,
        percent: 100,
        document_type: file.document_type || '',
        expiry: file.expiry || '',
      });
  const maxBytes = dir ? dir.fileMB * 1048576 : undefined;
  const files = useAttachments(items, maxBytes);
  const answers = answersWithDefaults(raw);
  const pages = sections(
    answers,
    [
      ...new Set([
        String(data.vehicle.city),
        ...cities,
        ...(dir?.cities || []).filter((c) => c.active).map((c) => c.name),
      ]),
    ],
    dir?.options.filter((o) => o.group === 'category').map((o) => o.name),
    dir?.options.filter((o) => o.group !== 'category').map((o) => o.name),
  ).slice(1, 4);
  return (
    <form
      className="rq-box lv"
      onSubmit={async (e) => {
        e.preventDefault();
        const reason = new FormData(e.currentTarget).get('reason');
        setBusy(true);
        try {
          const { vehicle, rates } = normalize(
            pages.flatMap((page) => page.flatMap((s) => s.fields)),
            answers,
          );
          const list = (kind: string) => files.items.filter((f) => f.kind === kind).map(metadata);
          await admin('requests/' + id, {
            action: 'specifications',
            reason,
            revision: data.revision,
            session: await files.session(),
            data: { vehicle, rates, photos: list('photos'), documents: list('documents') },
          });
          done();
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Edit vehicle</h2>
      <p>Unpublish before replacing public photos. Changes to rates require a separate pricing review.</p>
      <Fields
        sections={pages.flat()}
        answers={answers}
        set={(key, v) => setRaw({ ...raw, [key]: v })}
        errors={{}}
      />
      <Uploads files={files} minPhotos={dir?.minPhotos} maxPhotos={dir?.maxPhotos} maxMB={dir?.fileMB} errors={{}} attempted={false} />
      <label>
        Reason
        <input name="reason" required />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy || files.items.some((f) => !f.uploadId)} className="solid">
        Save changes
      </button>
    </form>
  );
}
