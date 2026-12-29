import { validateImage } from "./image-formats.js";

// Each fallback gets its own worker, released on success, error or timeout.
// Only pixels return; source bytes and metadata disappear with the worker.
function convert(bytes, ext) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./image-worker.js", import.meta.url), { type: "module" });
    const finish = (error, output) => {
      clearTimeout(timer);
      worker.terminate();
      error ? reject(error) : resolve(output);
    };
    const timer = setTimeout(() => finish(new Error("image-timeout")), 90000);
    worker.onmessage = ({ data }) => data.ok
      ? finish(null, data.bytes)
      : finish(new Error("image-decode"));
    worker.onerror = event => {
      event.preventDefault();
      finish(new Error("image-decode"));
    };
    worker.onmessageerror = () => finish(new Error("image-decode"));
    try { worker.postMessage({ bytes, ext }, [bytes.buffer]); }
    catch { finish(new Error("image-decode")); }
  });
}

export async function decodeImage(file) {
  const ext = validateImage(file);
  // Native decoding avoids loading the larger converter for everyday images.
  if (["jpg", "jpeg", "jpe", "jfif", "png", "webp", "avif", "bmp", "gif", "ico"].includes(ext)) {
    try { return await createImageBitmap(file); } catch { /* Local WASM fallback. */ }
  }
  const bytes = await convert(new Uint8Array(await file.arrayBuffer()), ext);
  return createImageBitmap(new Blob([bytes], { type: "image/png" }));
}
