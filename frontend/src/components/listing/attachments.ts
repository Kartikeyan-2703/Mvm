import { useEffect, useRef, useState } from 'react';
import { uploadService } from '../../services/uploadService';
import { uploads, validateFile } from '../../../../shared/listingValidation';

export type Kind = 'photos' | 'documents';
export interface Attachment {
  id: string;
  file: Pick<File, 'name' | 'type' | 'size'>;
  existing?: boolean;
  kind: Kind;
  url: string;
  cover: boolean;
  document_type: string;
  expiry: string;
  percent: number;
  error?: string;
  uploadId?: string;
}
export function metadata(item: Attachment) {
  const { file, cover, document_type, expiry, uploadId } = item;
  return {
    name: file.name,
    type: file.type,
    size: file.size,
    cover,
    document_type,
    expiry: expiry || undefined,
    uploadId,
  };
}

export function useAttachments(initial: Attachment[] = [], maxBytes = uploads.maxBytes) {
  const [session] = useState(uploadService.createSession);
  const [items, setItems] = useState<Attachment[]>(initial);
  const resources = useRef(new Map<string, { controller: AbortController; url: string }>());
  function dispose(id: string) {
    const entry = resources.current.get(id);
    if (entry) {
      entry.controller.abort();
      URL.revokeObjectURL(entry.url);
      resources.current.delete(id);
    }
  }
  useEffect(() => {
    const current = resources.current;
    return () =>
      current.forEach(({ controller, url }) => {
        controller.abort();
        URL.revokeObjectURL(url);
      });
  }, []);
  function patch(id: string, update: Partial<Attachment>) {
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...update } : item)));
  }
  async function start(item: Attachment) {
    const { id, file, url } = item;
    if (!(file instanceof File)) return;
    const controller = new AbortController();
    resources.current.set(id, { controller, url });
    patch(id, { error: undefined, percent: 0 });
    try {
      const result = await uploadService.upload(
        session,
        item.kind,
        file,
        (percent) => patch(id, { percent }),
        controller.signal,
      );
      patch(id, { uploadId: result.id });
    } catch (error) {
      if (!controller.signal.aborted)
        patch(id, { error: error instanceof Error ? error.message : 'Upload failed' });
    }
  }
  function add(kind: Kind, files: File[], replacing?: Attachment) {
    const hasCover = items.some((i) => i.cover);
    const added = files.map((file, index): Attachment => ({
      file,
      kind,
      id: crypto.randomUUID(),
      url: URL.createObjectURL(file),
      percent: 0,
      cover: kind === 'photos' && !hasCover && index === 0,
      document_type: replacing?.document_type ?? '',
      expiry: '',
    }));
    setItems((list) =>
      replacing ? list.map((item) => (item === replacing ? added[0] : item)) : [...list, ...added],
    );
    added.forEach((item) => {
      const valid = validateFile(kind, metadata(item));
      if (!valid.type || !valid.size || item.file.size > maxBytes) {
        resources.current.set(item.id, { url: item.url, controller: new AbortController() });
        return;
      }
      void start(item);
    });
  }
  function remove(item: Attachment) {
    dispose(item.id);
    setItems((list) => {
      const rest = list.filter((i) => i.id !== item.id);
      if (!item.cover) return rest;
      const first = rest.find((i) => i.kind === 'photos');
      return rest.map((i) => (i === first ? { ...i, cover: true } : i));
    });
  }
  function move(item: Attachment, other: Attachment) {
    setItems((list) => list.map((i) => (i === item ? other : i === other ? item : i)));
  }
  function cover(item: Attachment) {
    setItems((list) => list.map((i) => ({ ...i, cover: i.id === item.id })));
  }
  function clear() {
    items.forEach((i) => dispose(i.id));
    setItems([]);
  }
  return { items, add, remove, move, cover, patch, start, clear, session };
}
