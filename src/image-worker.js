import { initializeImageMagick } from "@imagemagick/magick-wasm";
import wasm from "@imagemagick/magick-wasm/magick.wasm?url&inline";
import { convertImage } from "./image-convert.js";

// Embedded in the same-origin worker script: no fetch, CDN or upload, even
// during initialization. This preserves the editors' connect-src 'none'.
self.onmessage = async ({ data: { bytes, ext } }) => {
  try {
    const binary = Uint8Array.from(atob(wasm.slice(wasm.indexOf(",") + 1)), char => char.charCodeAt(0));
    await initializeImageMagick(binary);
    const output = convertImage(bytes, ext);
    self.postMessage({ ok: true, bytes: output }, [output.buffer]);
  } catch {
    // Never return decoder messages that might contain private file contents.
    self.postMessage({ ok: false });
  }
};
