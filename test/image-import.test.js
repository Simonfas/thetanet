import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { ImageMagick, MagickColors, initializeImageMagick } from "@imagemagick/magick-wasm";
import { convertImage, icnsImage } from "../src/image-convert.js";
import { validateImage, imageError, imageExtensions, documentExtensions } from "../src/image-formats.js";

await initializeImageMagick(readFileSync(new URL("../node_modules/@imagemagick/magick-wasm/dist/x86/magick.wasm", import.meta.url)));

function fixture(format) {
  return ImageMagick.read(MagickColors.Red, 16, 12, image => {
    image.setAttribute("comment", "PRIVATE TEST METADATA");
    return image.write(format, data => new Uint8Array(data));
  });
}

// Minimal uncompressed Bayer DNG, generated here rather than storing a camera
// photo (and its GPS/serial-number metadata) in the repository.
function cameraDng() {
  const u16 = n => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; };
  const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
  const rational = values => Buffer.concat(values.flatMap(n => [u32(n), u32(1)]));
  const tags = [
    [254, 4, u32(0)], [256, 4, u32(64)], [257, 4, u32(64)], [258, 3, u16(16)],
    [259, 3, u16(1)], [262, 3, u16(32803)], [271, 2, Buffer.from("Theta\0")],
    [272, 2, Buffer.from("Synthetic\0")], [273, 4, u32(0)], [274, 3, u16(1)],
    [277, 3, u16(1)], [278, 4, u32(64)], [279, 4, u32(8192)], [284, 3, u16(1)],
    [33421, 3, Buffer.concat([u16(2), u16(2)])], [33422, 1, Buffer.from([0, 1, 1, 2])],
    [50706, 1, Buffer.from([1, 4, 0, 0])], [50707, 1, Buffer.from([1, 1, 0, 0])],
    [50708, 2, Buffer.from("Theta Synthetic Camera\0")], [50714, 3, u16(0)],
    [50717, 4, u32(65535)], [50721, 10, rational([1, 0, 0, 0, 1, 0, 0, 0, 1])],
    [50728, 5, rational([1, 1, 1])], [50778, 3, u16(21)],
  ];
  const header = Buffer.from([73, 73, 42, 0, 8, 0, 0, 0]);
  const ifd = Buffer.alloc(2 + tags.length * 12 + 4);
  ifd.writeUInt16LE(tags.length);
  const extra = [];
  let offset = header.length + ifd.length;
  for (const [i, [tag, type, data]] of tags.entries()) {
    const at = 2 + i * 12;
    ifd.writeUInt16LE(tag, at);
    ifd.writeUInt16LE(type, at + 2);
    ifd.writeUInt32LE(data.length / ({ 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 10: 8 }[type]), at + 4);
    if (data.length <= 4) data.copy(ifd, at + 8);
    else {
      ifd.writeUInt32LE(offset, at + 8);
      extra.push(data);
      offset += data.length;
    }
  }
  ifd.writeUInt32LE(offset, 2 + tags.findIndex(([tag]) => tag === 273) * 12 + 8);
  const pixels = Buffer.alloc(8192);
  for (let i = 0; i < 4096; i++) pixels.writeUInt16LE([16000, 32000, 32000, 8000][(Math.floor(i / 64) % 2) * 2 + i % 2], i * 2);
  return Buffer.concat([header, ifd, ...extra, pixels]);
}

test("Camera RAW uses actual demosaicing instead of a JPEG preview", async () => {
  const png = convertImage(cameraDng(), "dng");
  const meta = await sharp(png).metadata();
  assert.equal(meta.format, "png");
  assert.equal(meta.width, 64);
  assert.equal(meta.height, 64);
  assert.equal(meta.exif, undefined);
});

test("Local decoder converts real image bytes to PNG without source metadata", async () => {
  const formats = {
    png: "PNG", jpeg: "JPEG", jfif: "JPEG", jpe: "JPEG", jpg: "JPEG",
    tif: "TIFF", tiff: "TIFF", bmp: "BMP", gif: "GIF", ico: "ICO",
    pcx: "PCX", ppm: "PPM", tga: "TGA", jp2: "JP2", jpf: "JP2",
    j2k: "J2K", jxl: "JXL", psd: "PSD", psb: "PSB", avif: "AVIF", webp: "WEBP",
  };
  for (const [ext, format] of Object.entries(formats)) {
    const png = convertImage(fixture(format), ext);
    const meta = await sharp(png).metadata();
    assert.equal(meta.format, "png", ext);
    assert.equal(meta.width, 16, ext);
    assert.equal(meta.height, 12, ext);
    assert.equal(meta.exif, undefined, ext);
    assert.equal(meta.xmp, undefined, ext);
    assert.equal(Buffer.from(png).includes(Buffer.from("PRIVATE TEST METADATA")), false, ext);
    const { data } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.ok(data[0] > 230 && data[1] < 25 && data[2] < 25 && data[3] === 255, ext);
  }
});

function icns(chunks) {
  const encoded = chunks.map(([kind, data]) => {
    const header = Buffer.alloc(8);
    header.write(kind);
    header.writeUInt32BE(data.length + 8, 4);
    return Buffer.concat([header, data]);
  });
  const header = Buffer.alloc(8);
  header.write("icns");
  header.writeUInt32BE(encoded.reduce((n, b) => n + b.length, 8), 4);
  return Buffer.concat([header, ...encoded]);
}

test("ICNS selects its largest embedded image and rejects malformed chunks", async () => {
  const small = await sharp({ create: { width: 16, height: 16, channels: 4, background: "#f00" } }).png().toBuffer();
  const large = await sharp({ create: { width: 256, height: 256, channels: 4, background: "#00f" } }).png().toBuffer();
  const bytes = icns([["icp4", small], ["ic08", large]]);
  const png = convertImage(bytes, "icns");
  assert.equal((await sharp(png).metadata()).width, 256);
  assert.throws(() => icnsImage(bytes.subarray(0, bytes.length - 1)));
  const corrupt = Buffer.from(bytes);
  corrupt.writeUInt32BE(0, 12);
  assert.throws(() => icnsImage(corrupt));
  assert.throws(() => icnsImage(icns([["icp4", new Uint8Array(4)]])));
});

test("File validation accepts empty camera MIME types but not unsupported documents", () => {
  for (const ext of imageExtensions) assert.equal(validateImage({ name: "TEST." + ext.toUpperCase(), size: 12, type: "" }), ext);
  assert.equal(validateImage({ name: "clipboard", size: 12, type: "image/png" }), "png");
  for (const ext of documentExtensions) {
    assert.throws(() => validateImage({ name: "test." + ext, size: 12, type: "image/png" }), /image-document/);
  }
  assert.throws(() => validateImage({ name: "large.tif", size: 33 * 1024 * 1024 }), /image-size/);
  assert.throws(() => validateImage({ name: "empty.png", size: 0 }), /image-size/);
  assert.throws(() => validateImage({ name: "test.svg", size: 12, type: "image/png" }), /image-format/);
  assert.throws(() => convertImage(new TextEncoder().encode("not an image"), "tiff"));
  for (const language of [0, 1]) {
    assert.ok(imageError(new Error("image-document"), (...text) => text[language]).includes("XPS"));
  }
});
