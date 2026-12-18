import { uploads } from '../shared/listingValidation.ts';

// Phase 2 supplies a trusted prefix and size read from private storage.
// This rejects obvious mismatches before decoding. It does not replace decoding or malware scans.
export function matchesStoredFile(
  kind: 'photos' | 'documents',
  declared: { type: string; size: number },
  storedBytes: number,
  prefix: Uint8Array,
): boolean {
  if (!Number.isSafeInteger(storedBytes) || storedBytes < 1 || prefix.length > storedBytes ||
      storedBytes !== declared.size || storedBytes > uploads.maxBytes ||
      !uploads[kind].types.includes(declared.type)) return false;
  const starts = (...bytes: number[]) => bytes.every((value, index) => prefix[index] === value);
  switch (declared.type) {
    case 'image/jpeg': return starts(0xff,0xd8,0xff);
    case 'image/png': return starts(0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a);
    case 'image/webp': return starts(0x52,0x49,0x46,0x46) &&
      String.fromCharCode(...prefix.slice(8,12)) === 'WEBP';
    case 'application/pdf': return starts(0x25,0x50,0x44,0x46,0x2d);
    default: return false;
  }
}
