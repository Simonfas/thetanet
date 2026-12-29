// Shared by the two editors and the isolated decoder. Never infer support from
// image/* alone: camera files often have an empty or generic MIME type.
export const rawExtensions = "3fr arw cr2 cr3 crw dcr dng erf iiq kdc mos mrw nef orf pef raf raw rw2".split(" ");
export const imageExtensions = [
  ...rawExtensions,
  ..."avif bmp gif heic heif icns ico j2k jfif jp2 jpe jpeg jpf jpg jxl pcd pcx png ppm psb psd tga tif tiff webp xcf".split(" "),
].sort();
export const documentExtensions = ["eps", "odg", "ps", "pub", "xps"];
export const imageAccept = imageExtensions.map(ext => "." + ext).join(",");
export const maxImageBytes = 32 * 1024 * 1024;
const mimeExtensions = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
  "image/avif": "avif", "image/gif": "gif", "image/bmp": "bmp",
  "image/heic": "heic", "image/heif": "heif", "image/tiff": "tif",
  "image/x-icon": "ico", "image/vnd.microsoft.icon": "ico",
};

export function imageExtension(file) {
  const ext = /\.([a-z0-9]+)$/i.exec(file?.name || "")?.[1].toLowerCase();
  // Clipboard images may not have an extension. A known unsupported extension
  // must not be hidden by a misleading MIME type.
  return ext || mimeExtensions[file?.type] || "";
}

export function validateImage(file) {
  const ext = imageExtension(file);
  if (documentExtensions.includes(ext)) throw new Error("image-document");
  if (!file || !file.size || file.size > maxImageBytes) throw new Error("image-size");
  if (!imageExtensions.includes(ext)) throw new Error("image-format");
  return ext;
}

export function imageError(error, t) {
  switch (error?.message) {
    case "image-count":
      return t("Vælg mellem 1 og 12 billeder.", "Choose between 1 and 12 images.");
    case "image-dimensions":
      return t("Billedet må højst være 24 megapixel og 8192 px pr. side.", "The image must be no larger than 24 megapixels and 8192 px per side.");
    case "image-document":
      return t(
        "EPS, PS, ODG, PUB og XPS kræver en separat dokumentkonverter og understøttes endnu ikke. Eksportér filen som PNG i det lokale originalprogram.",
        "EPS, PS, ODG, PUB and XPS require a separate document converter and are not supported yet. Export the file as PNG in its local source application.",
      );
    case "image-size":
      return t("Filen er tom eller større end 32 MiB.", "The file is empty or larger than 32 MiB.");
    case "image-timeout":
      return t("Den lokale konvertering tog for lang tid. Prøv en mindre fil.", "Local conversion took too long. Try a smaller file.");
    default:
      return t(
        "Kunne ikke åbne billedet lokalt. Kontrollér filtype, størrelse og om filen er beskadiget. Visse formatvarianter understøttes ikke.",
        "Could not open the image locally. Check its type, size and whether it is damaged. Some format variants are not supported.",
      );
  }
}
