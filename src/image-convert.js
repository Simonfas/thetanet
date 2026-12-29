import {
  ImageMagick, MagickReadSettings, MagickFormat, ResourceLimits, ColorSpace,
} from "@imagemagick/magick-wasm";
import { imageExtensions, maxImageBytes } from "./image-formats.js";

// Modern ICNS containers hold several PNG/JP2 representations. Select the
// largest supported representation, rather than silently using a thumbnail.
export function icnsImage(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = start => String.fromCharCode(...bytes.subarray(start, start + 4));
  if (bytes.length < 8 || text(0) !== "icns" || view.getUint32(4) !== bytes.length) throw Error();
  const sizes = { icp4: 16, icp5: 32, icp6: 64, ic07: 128, ic08: 256, ic09: 512, ic10: 1024, ic11: 32, ic12: 64, ic13: 256, ic14: 512 };
  let best;
  for (let offset = 8; offset < bytes.length;) {
    if (offset + 8 > bytes.length) throw Error();
    const kind = text(offset), length = view.getUint32(offset + 4);
    if (length < 8 || offset + length > bytes.length) throw Error();
    const data = bytes.subarray(offset + 8, offset + length);
    const png = data.length >= 8 && data[0] === 137 && data[1] === 80 && data[2] === 78 && data[3] === 71;
    const jp2 = data.length >= 12 && data[4] === 106 && data[5] === 80 && data[6] === 32 && data[7] === 32;
    const j2k = data.length >= 4 && data[0] === 255 && data[1] === 79 && data[2] === 255 && data[3] === 81;
    if (sizes[kind] && (png || jp2 || j2k) && (!best || sizes[kind] > best.size)) {
      best = { bytes: data, format: png ? MagickFormat.Png : MagickFormat.Jp2, size: sizes[kind] };
    }
    offset += length;
  }
  if (!best) throw Error();
  return best;
}

export function convertImage(bytes, ext) {
  if (!imageExtensions.includes(ext) || !bytes.length || bytes.length > maxImageBytes) throw Error();
  ResourceLimits.memory = BigInt(384 * 1024 * 1024);
  ResourceLimits.maxMemoryRequest = BigInt(384 * 1024 * 1024);
  ResourceLimits.disk = 0n;
  ResourceLimits.width = 32768n;
  ResourceLimits.height = 32768n;
  ResourceLimits.listLength = 256n;
  ResourceLimits.time = 60n;
  const aliases = { jfif: "JPEG", jpe: "JPEG", jpg: "JPEG", jpf: "JP2", j2k: "JP2", tif: "TIFF", heif: "HEIC" };
  // Camera format names select the built-in LibRaw decoder. DCRAW would
  // instead invoke an external executable, which is not available in a browser.
  let format = aliases[ext] || ext.toUpperCase();
  if (ext === "icns") ({ bytes, format } = icnsImage(bytes));
  const settings = new MagickReadSettings({ format, frameIndex: 0, frameCount: 1 });
  const output = image => {
    if (image.width * image.height > 100000000) throw Error();
    image.autoOrient();
    image.colorSpace = ColorSpace.sRGB;
    image.strip();
    return image.write(MagickFormat.Png, data => new Uint8Array(data));
  };
  if (ext === "xcf") {
    // XCF has no saved composite: combine its layers in the decoder.
    return ImageMagick.readCollection(bytes, new MagickReadSettings({ format }), images => images.merge(output));
  }
  return ImageMagick.read(bytes, settings, output);
}
