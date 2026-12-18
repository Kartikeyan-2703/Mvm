import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { matchesStoredFile } from './fileValidation.ts';
import { ensure, RequestError } from './errors.mjs';

export async function inspectFile(slot, bytes) {
  const { kind, mime, bytes: size } = slot;
  ensure(
    matchesStoredFile(kind, { type: mime, size }, bytes.length, bytes.subarray(0, 16)),
    422,
    'The actual file type or size does not match the upload.',
  );
  try {
    if (mime === 'application/pdf') {
      const pdf = await PDFDocument.load(bytes, { throwOnInvalidObject: true, updateMetadata: false });
      if (!pdf.getPageCount()) throw new Error();
      return bytes;
    }
    const image = sharp(bytes, { limitInputPixels: 40000000, failOn: 'warning' });
    const info = await image.metadata();
    if ('image/' + info.format !== mime || (info.pages ?? 1) > 1) throw new Error();
    // Fully decode even image documents. Preserve originals for documents only.
    if (kind === 'documents') {
      await image.stats();
      return bytes;
    }
    // Auto-orient before re-encoding. Sharp drops EXIF, GPS, XMP and ICC by default.
    return await image
      .rotate()
      .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: 'white' })
      .jpeg({ quality: 86 })
      .toBuffer();
  } catch {
    throw new RequestError(422, 'This file is corrupt or unsupported. Please replace it.');
  }
}
