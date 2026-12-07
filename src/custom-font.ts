import type { Fonts, FontFamily } from "@excalidraw/excalidraw";
import type { ExcalidrawFontFace } from "@excalidraw/excalidraw/fonts/ExcalidrawFontFace";

export const MAX_FONT_BYTES = 2 * 1024 * 1024;

export function fontMime(path: string, bytes: ArrayBuffer): string {
  if (!bytes.byteLength || bytes.byteLength > MAX_FONT_BYTES) throw new Error("Custom fonts must be smaller than 2 MB.");
  const header = new Uint8Array(bytes, 0, Math.min(4, bytes.byteLength));
  const signature = String.fromCharCode(...header);
  const extension = path.split('.').pop()?.toLowerCase();
  if (extension === 'woff2' && signature === 'wOF2') return 'font/woff2';
  if (extension === 'woff' && signature === 'wOFF') return 'font/woff';
  if (extension === 'otf' && signature === 'OTTO') return 'font/otf';
  if (extension === 'ttf' && header.join(',') === '0,1,0,0') return 'font/ttf';
  throw new Error("Choose a valid WOFF2, WOFF, TTF or OTF font file inside this vault.");
}

export async function setCustomFont(
  registry: typeof Fonts.registered, family: FontFamily, dataURI: string, fontSet: FontFaceSet
): Promise<() => void> {
  const current = registry.get(family);
  const original = current?.fontFaces[0];
  if (!current || !original) throw new Error("Excalifont is not registered.");

  // Keep the built-in family ID so existing drawings still use this setting.
  const Font = original.constructor as typeof ExcalidrawFontFace;
  const replacement = new Font(original.family, dataURI, { unicodeRange: 'U+0-10FFFF' }, original.cssFamily);
  const loadedFace = await replacement.fontFace.load();
  const active = { ...current, fontFaces: [replacement] };
  for (const face of current.fontFaces) fontSet.delete(face.fontFace);
  fontSet.add(loadedFace);
  registry.set(family, active);
  return () => {
    fontSet.delete(loadedFace);
    if (registry.get(family) === active) registry.set(family, current);
  };
}
