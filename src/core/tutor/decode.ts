// Tutorial files' bytes → text. Pure (TextDecoder only).
//
// The handed-over pages are Word "filtered HTML": every one declares charset=windows-1252, but some were saved as UTF-8
// (file(1) says so for 37 of 117), and the reference warned that some files may be UTF-16. So the bytes decide, not the
// meta tag: a UTF-16 or UTF-8 byte-order mark first; then strict UTF-8; else windows-1252.
export type Encoding = 'utf-16le' | 'utf-16be' | 'utf-8' | 'windows-1252';

export function detectEncoding(b: Uint8Array): { enc: Encoding; bom: number } {
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return { enc: 'utf-16le', bom: 2 };
  if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) return { enc: 'utf-16be', bom: 2 };
  if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return { enc: 'utf-8', bom: 3 };
  // No BOM: UTF-16 without one shows as NULs in every other byte of ASCII text.
  if (b.length >= 4 && b[1] === 0 && b[3] === 0 && b[0] !== 0) return { enc: 'utf-16le', bom: 0 };
  if (b.length >= 4 && b[0] === 0 && b[2] === 0 && b[1] !== 0) return { enc: 'utf-16be', bom: 0 };
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(b);
    return { enc: 'utf-8', bom: 0 };
  } catch {
    return { enc: 'windows-1252', bom: 0 };
  }
}

export function decodeText(b: Uint8Array): string {
  const { enc, bom } = detectEncoding(b);
  return new TextDecoder(enc).decode(b.subarray(bom));
}
