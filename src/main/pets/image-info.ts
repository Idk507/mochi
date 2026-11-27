// Reads pixel size and type from PNG and WebP headers, without decoding the image.
export type ImageInfo = { width: number; height: number; mime: 'image/png' | 'image/webp' };

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPng(data: Buffer): ImageInfo | null {
  if (data.length < 24 || !data.subarray(0, 8).equals(PNG_SIGNATURE)) return null;
  if (data.toString('latin1', 12, 16) !== 'IHDR') return null;
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), mime: 'image/png' };
}

function webpSize(data: Buffer): { width: number; height: number } | null {
  const chunk = data.toString('latin1', 12, 16);
  if (chunk === 'VP8X') {
    return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 };
  }
  if (chunk === 'VP8L' && data[20] === 0x2f) {
    const bits = data.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8 ' && data.readUIntLE(23, 3) === 0x2a019d) {
    return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff };
  }
  return null;
}

function readWebp(data: Buffer): ImageInfo | null {
  if (data.length < 30 || data.toString('latin1', 0, 4) !== 'RIFF') return null;
  if (data.toString('latin1', 8, 12) !== 'WEBP') return null;
  const size = webpSize(data);
  return size && { ...size, mime: 'image/webp' };
}

/** Returns null for anything that is not a recognisable PNG or WebP. */
export function readImageInfo(data: Buffer): ImageInfo | null {
  const info = readPng(data) ?? readWebp(data);
  return info && info.width > 0 && info.height > 0 ? info : null;
}

export const toDataUrl = (info: ImageInfo, data: Buffer): string =>
  `data:${info.mime};base64,${data.toString('base64')}`;
