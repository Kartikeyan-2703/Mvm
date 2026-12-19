import { useState } from 'react';
import { documentTypes, uploads } from '../../../../shared/listingValidation';
import { ListingDropdown } from './ListingDropdown';
import type { useAttachments } from './attachments';

export function Uploads({
  files,
  errors,
  attempted,
  minPhotos,
  maxPhotos,
  maxMB,
}: {
  files: ReturnType<typeof useAttachments>;
  errors: Record<string, string>;
  attempted: boolean;
  minPhotos?: number;
  maxPhotos?: number;
  maxMB?: number;
}) {
  const [overLimit, setOverLimit] = useState('');
  const effectiveMaxMB = maxMB ?? uploads.maxBytes / 1048576;
  return (
    <>
      {(['photos', 'documents'] as const).map((kind) => {
        const photos = kind === 'photos';
        const list = files.items.filter((i) => i.kind === kind);
        const limit = photos
          ? {
              ...uploads.photos,
              min: minPhotos ?? uploads.photos.min,
              max: maxPhotos ?? uploads.photos.max,
            }
          : uploads.documents;
        return (
          <section className="lv-section" key={kind}>
            <h3>
              {photos ? 'Vehicle photos' : 'Verification documents'}{' '}
              <small>
                {list.length} / {limit.max}
              </small>
            </h3>
            <p>
              {photos
                ? 'Include exterior, serving window, kitchen and equipment views. Use the arrows to change the order.'
                : 'Optional for now. Ownership and supporting documents help verify your authority to rent. Do not upload Aadhaar.'}
            </p>
            <label className="lv-drop">
              <input
                type="file"
                className="sr-only"
                multiple
                accept={limit.types.join(',')}
                disabled={list.length >= limit.max}
                onChange={(e) => {
                  const selected = Array.from(e.target.files ?? []);
                  e.target.value = '';
                  if (selected.length + list.length > limit.max) {
                    setOverLimit(kind);
                    return;
                  }
                  setOverLimit('');
                  files.add(kind, selected);
                }}
              />
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6" />
              </svg>
              <strong>Add {kind}</strong>
              <span>
                {limit.min ? limit.min + '–' + limit.max : 'Up to ' + limit.max} files ·{' '}
                {limit.types.map((t) => t.split('/')[1].toUpperCase()).join(', ')} ·{' '}
                {effectiveMaxMB} MB each
              </span>
            </label>
            {overLimit === kind && (
              <p role="alert" className="lv-error">
                No files added. Select up to {limit.max - list.length} more {kind}.
              </p>
            )}
            {attempted && errors[kind] && (
              <p className="lv-error">
                Choose {limit.min}–{limit.max} {kind}.
              </p>
            )}
            {list.map((item, index) => {
              const key = kind + '.' + index;
              const invalid = errors[key + '.type'] || errors[key + '.size'];
              return (
                <div className="lv-file" key={item.id}>
                  {photos && !invalid && <img src={item.url} alt={'Vehicle photo ' + (index + 1)} />}
                  <div className="min-w-0 flex-1">
                    <strong>{item.file.name}</strong>
                    {invalid ? (
                      <p className="lv-error">
                        Unsupported format or file size. Remove and replace this file.
                      </p>
                    ) : item.error ? (
                      <p className="lv-error">
                        {item.error}{' '}
                        <button type="button" onClick={() => files.start(item)}>
                          Retry
                        </button>
                      </p>
                    ) : item.uploadId ? (
                      <p>Ready {item.cover ? '· Cover photo' : ''}</p>
                    ) : (
                      <progress max="100" value={item.percent} aria-label={'Uploading ' + item.file.name} />
                    )}
                    {!photos && item.existing && (
                      <label className="block text-primary mt-2">
                        Replace document
                        <input
                          className="block max-w-full text-sm"
                          type="file"
                          accept={limit.types.join(',')}
                          onChange={(e) => {
                            const replacement = e.target.files?.[0];
                            if (replacement) files.add(kind, [replacement], item);
                          }}
                        />
                      </label>
                    )}
                    {!photos && !item.existing && (
                      <>
                        <label>
                          Document type
                          <ListingDropdown
                            field="document_type"
                            placeholder="Select document type"
                            options={documentTypes}
                            value={item.document_type}
                            onChange={(e) => files.patch(item.id, { document_type: e.target.value })}
                          />
                        </label>
                        {attempted && errors[key + '.document_type'] && (
                          <span className="lv-error">Choose a document type.</span>
                        )}
                        <label>
                          Expiry, if applicable
                          <input
                            type="date"
                            value={item.expiry}
                            onChange={(e) => files.patch(item.id, { expiry: e.target.value })}
                          />
                        </label>
                        {errors[key + '.expiry'] && <span className="lv-error">Check the expiry date.</span>}
                        {!invalid && (
                          <a href={item.url} target="_blank" rel="noopener noreferrer">
                            Preview document
                          </a>
                        )}
                      </>
                    )}
                    <div className="flex flex-wrap gap-x-3">
                      {photos && (
                        <>
                          <button
                            type="button"
                            aria-label="Move photo earlier"
                            disabled={!index}
                            onClick={() => files.move(item, list[index - 1])}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label="Move photo later"
                            disabled={index === list.length - 1}
                            onClick={() => files.move(item, list[index + 1])}
                          >
                            ↓
                          </button>
                          {!item.cover && (
                            <button type="button" onClick={() => files.cover(item)}>
                              Set cover
                            </button>
                          )}
                        </>
                      )}
                      <button type="button" onClick={() => files.remove(item)}>
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </>
  );
}
