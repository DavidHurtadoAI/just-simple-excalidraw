import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const releaseDirectory = path.join(projectDirectory, "dist");
const excalidrawDirectory = path.join(projectDirectory, "node_modules", "@excalidraw", "excalidraw", "dist", "prod");
const latinExcalifont = "Excalifont/Excalifont-Regular-a88b72a24fb54c9f94e3b5fdaa7481c9.woff2";

async function inlineSingleFont(content) {
  const pattern = /(["'])\.\/fonts\/([^"']+\.woff2)\1/g;
  const matches = [...content.matchAll(pattern)];
  if (matches.length === 0) {
    throw new Error("No se han encontrado referencias de fuentes de Excalidraw.");
  }

  const font = await readFile(path.join(excalidrawDirectory, "fonts", latinExcalifont));
  const dataUri = `data:font/woff2;base64,${font.toString("base64")}`;
  const compacted = content.replace(pattern, "__JSE_LATIN_FONT__");
  const strictDirective = '"use strict";';
  if (!compacted.startsWith(strictDirective)) {
    throw new Error("No se ha encontrado el encabezado esperado del bundle.");
  }
  const withFont = `${strictDirective}const __JSE_LATIN_FONT__=${JSON.stringify(dataUri)};${compacted.slice(strictDirective.length)}`;
  if (pattern.test(withFont)) {
    throw new Error("Quedan rutas de fuentes sin integrar.");
  }
  return { content: withFont, count: matches.length };
}

function removeCssFontFaces(content) {
  const pattern = /@font-face\s*\{[^{}]*\.\/fonts\/[^{}]*\}/g;
  const matches = [...content.matchAll(pattern)];
  if (matches.length === 0) {
    throw new Error("No se han encontrado reglas CSS de fuentes de Excalidraw.");
  }
  const compacted = content.replace(pattern, "");
  if (compacted.includes("./fonts/")) {
    throw new Error("Quedan rutas CSS de fuentes sin eliminar.");
  }
  return { content: compacted, count: matches.length };
}

async function removeDeprecatedArtifacts(targetDirectory) {
  await Promise.all([
    rm(path.join(targetDirectory, "fonts"), { recursive: true, force: true }),
    rm(path.join(targetDirectory, "LICENSE.md"), { force: true }),
    rm(path.join(targetDirectory, "THIRD_PARTY_LICENSES"), { recursive: true, force: true })
  ]);
}

async function buildDistribution(targetDirectory, compactJavaScript, compactStyles) {
  await mkdir(targetDirectory, { recursive: true });
  await removeDeprecatedArtifacts(targetDirectory);

  await writeFile(path.join(targetDirectory, "main.js"), compactJavaScript, "utf8");
  const manifest = await readFile(path.join(projectDirectory, "manifest.json"), "utf8");
  await writeFile(path.join(targetDirectory, "manifest.json"), manifest.replace(/\r\n/g, "\n"), "utf8");
  await copyFile(path.join(projectDirectory, "LICENSE"), path.join(targetDirectory, "LICENSE"));
  await copyFile(path.join(projectDirectory, "THIRD_PARTY_NOTICES.md"), path.join(targetDirectory, "THIRD_PARTY_NOTICES.md"));
  await writeFile(path.join(targetDirectory, "styles.css"), compactStyles, "utf8");
}

const [bundledJavaScript, excalidrawCss, localCss, projectLicense, notices] = await Promise.all([
  readFile(path.join(projectDirectory, "main.js"), "utf8"),
  readFile(path.join(excalidrawDirectory, "index.css"), "utf8"),
  readFile(path.join(projectDirectory, "src", "styles.css"), "utf8"),
  readFile(path.join(projectDirectory, "LICENSE"), "utf8"),
  readFile(path.join(projectDirectory, "THIRD_PARTY_NOTICES.md"), "utf8")
]);
const compactJavaScript = await inlineSingleFont(bundledJavaScript);
const compactStyles = removeCssFontFaces(excalidrawCss);
const releaseStyles = `${compactStyles.content}\n\n${localCss}`.replace(/\r\n/g, "\n");
const licenseText = (projectLicense.trim() + "\n\n" + notices.trim()).replace(/\r\n/g, "\n").replaceAll("*/", "* /");
const releaseJavaScript = compactJavaScript.content + "\n/*! Just Simple Excalidraw and third-party licenses\n\n" + licenseText + "\n*/\n";

// Keep the root build artifact identical to the published one. Obsidian's
// reproducibility check compares this file with the release asset.
await writeFile(path.join(projectDirectory, "main.js"), releaseJavaScript, "utf8");
await buildDistribution(releaseDirectory, releaseJavaScript, releaseStyles);
console.log(`Bundle con Mermaid local: ${compactJavaScript.count} referencias usan una fuente latina integrada y ${compactStyles.count} reglas CSS de fuente se han eliminado.`);
