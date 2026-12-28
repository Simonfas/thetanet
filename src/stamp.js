const encoder = new TextEncoder();

export const stampText = "Billedet er redigeret på https://thetanet.dk";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function u32(n) {
  return new Uint8Array([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
}

function concat(parts) {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function pngChunk(type, data) {
  const name = encoder.encode(type);
  return concat([u32(data.length), name, data, u32(crc32(concat([name, data])))]);
}

// iTXt: keyword, compression flag, compression method, language and translated keyword are empty.
function stampPng(bytes) {
  const text = concat([encoder.encode("Comment\0\0\0\0\0"), encoder.encode(stampText)]);
  const afterIhdr = 33;
  return concat([bytes.slice(0, afterIhdr), pngChunk("iTXt", text), bytes.slice(afterIhdr)]);
}

function stampJpeg(bytes) {
  const payload = encoder.encode(stampText);
  const length = payload.length + 2;
  const segment = concat([new Uint8Array([0xff, 0xfe, length >> 8, length & 255]), payload]);
  return concat([bytes.slice(0, 2), segment, bytes.slice(2)]);
}

// Replaces the file's metadata with the credit text. Other formats are returned unchanged.
export async function stamp(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (blob.type === "image/png") return new Blob([stampPng(bytes)], { type: blob.type });
  if (blob.type === "image/jpeg") return new Blob([stampJpeg(bytes)], { type: blob.type });
  return blob;
}
