// RIFF WAV encode/decode for 16-bit PCM (what DECtalk writes: WAVE_FORMAT_1M16, 44-byte header).

/** The 44-byte RIFF/WAVE header of 16-bit PCM holding `dataBytes` bytes of samples. */
export function wavHeader(dataBytes: number, sampleRate: number, channels = 1): Uint8Array<ArrayBuffer> {
  const h = new Uint8Array(44);
  const v = new DataView(h.buffer);
  const tag = (o: number, s: string) => { for (let i = 0; i < 4; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  tag(0, 'RIFF'); v.setUint32(4, 36 + dataBytes, true); tag(8, 'WAVE');
  tag(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, channels, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * channels * 2, true);
  v.setUint16(32, channels * 2, true); v.setUint16(34, 16, true);
  tag(36, 'data'); v.setUint32(40, dataBytes, true);
  return h;
}

export function encodeWav(pcm: Int16Array, sampleRate: number, channels = 1): ArrayBuffer {
  const dataBytes = pcm.length * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  new Uint8Array(buf).set(wavHeader(dataBytes, sampleRate, channels));
  const v = new DataView(buf);
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, pcm[i], true);
  return buf;
}

export interface DecodedWav { pcm: Int16Array; sampleRate: number; channels: number }

/** Decodes 16-bit PCM WAV. Walks chunks (skips LIST etc.); tolerates a data size past EOF. */
export function decodeWav(input: ArrayBuffer | Uint8Array): DecodedWav {
  const u8 = input instanceof Uint8Array ? input : new Uint8Array(input);
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const tag = (o: number) => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
  if (u8.length < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('not a RIFF/WAVE file');
  let fmt: { channels: number; sampleRate: number; bits: number; format: number } | null = null;
  let off = 12;
  while (off + 8 <= u8.length) {
    const id = tag(off);
    const size = v.getUint32(off + 4, true);
    const body = off + 8;
    if (id === 'fmt ') {
      fmt = { format: v.getUint16(body, true), channels: v.getUint16(body + 2, true),
              sampleRate: v.getUint32(body + 4, true), bits: v.getUint16(body + 14, true) };
    } else if (id === 'data') {
      if (!fmt) throw new Error('WAV data chunk before fmt chunk');
      if (fmt.format !== 1 || fmt.bits !== 16) throw new Error(`unsupported WAV format ${fmt.format}/${fmt.bits}-bit`);
      const n = Math.floor(Math.min(size, u8.length - body) / 2);
      const pcm = new Int16Array(n);
      for (let i = 0; i < n; i++) pcm[i] = v.getInt16(body + i * 2, true);
      return { pcm, sampleRate: fmt.sampleRate, channels: fmt.channels };
    }
    off = body + size + (size & 1);
  }
  throw new Error('WAV has no data chunk');
}

export function rms(pcm: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < pcm.length; i++) s += pcm[i] * pcm[i];
  return pcm.length ? Math.sqrt(s / pcm.length) : 0;
}
