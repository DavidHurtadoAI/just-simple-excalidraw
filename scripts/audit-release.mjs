import { access, readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertNoFirebaseCredentials } from "./excalidraw-environment.mjs";

const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDirectory = path.join(projectDirectory, "dist");
const requiredFiles = ["main.js", "manifest.json", "styles.css", "LICENSE", "THIRD_PARTY_NOTICES.md"];
const syncStandardFileLimit = 5_000_000;

for (const file of requiredFiles) {
  await access(path.join(distDirectory, file));
}

const [main, styles, manifestText, source, sourceStyles, metadataText] = await Promise.all([
  readFile(path.join(distDirectory, "main.js"), "utf8"),
  readFile(path.join(distDirectory, "styles.css"), "utf8"),
  readFile(path.join(distDirectory, "manifest.json"), "utf8"),
  readFile(path.join(projectDirectory, "main.ts"), "utf8"),
  readFile(path.join(projectDirectory, "src", "styles.css"), "utf8"),
  readFile(path.join(projectDirectory, "build-meta.json"), "utf8")
]);
const manifest = JSON.parse(manifestText);
const notices = await readFile(path.join(distDirectory, "THIRD_PARTY_NOTICES.md"), "utf8");
if (!notices.includes("## License texts") || !main.includes(notices.trim().replaceAll("*/", "* /"))) {
  throw new Error("The installed main.js must include the complete third-party notices.");
}
assertNoFirebaseCredentials(main);
assertNoFirebaseCredentials(await readFile(path.join(projectDirectory, "main.js"), "utf8"));
if (manifest.id !== "just-simple-excalidraw" || !manifest.version || !manifest.minAppVersion) {
  throw new Error("El manifest de distribución no contiene los metadatos mínimos esperados.");
}
if (manifest.isDesktopOnly !== false) {
  throw new Error("El manifest de distribución debe habilitar el plugin en Obsidian móvil.");
}
const metadata = JSON.parse(metadataText);
const externalRuntimeImports = [...new Set(Object.values(metadata.outputs).flatMap((output) =>
  output.imports.filter((entry) => entry.external).map((entry) => entry.path)
))];
if (externalRuntimeImports.some((dependency) => dependency !== "obsidian")) {
  throw new Error(`El bundle móvil contiene dependencias de ejecución no compatibles: ${externalRuntimeImports.join(", ")}.`);
}
if (main.includes("./fonts/") || styles.includes("./fonts/") || source.includes("EXCALIDRAW_ASSET_PATH")) {
  throw new Error("La distribución conserva una ruta de fuente local en vez de un recurso integrado.");
}
const embeddedLatinFont = (main.match(/const __JSE_LATIN_FONT__=/g) ?? []).length;
if (embeddedLatinFont !== 1 || styles.includes("data:font/woff2;base64,")) {
  throw new Error("La distribución debe incluir exactamente una fuente latina integrada y ninguna fuente CSS adicional.");
}
if (sourceStyles.includes("!important")) {
  throw new Error("The plugin stylesheet must not use !important.");
}
if (/createElement\(\s*["']script["']/.test(main)) {
  throw new Error("The bundle must not create dynamic <script> elements.");
}
if (/\b(?:eval\s*\(|new Function\b)/.test(main)) {
  throw new Error("The bundle must not execute dynamically generated code.");
}
if (/\b(fetch|XMLHttpRequest|WebSocket)\b/.test(source)) {
  throw new Error("El código fuente contiene una API de red que contradice la promesa de funcionamiento local.");
}
if (/\blocalStorage\b|\bsessionStorage\b/.test(source)) {
  throw new Error("The plugin source must use Obsidian persistence APIs instead of web storage.");
}
const inputs = Object.keys(metadata.inputs).map(input => input.replaceAll("\\", "/"));
if (!["@excalidraw/mermaid-to-excalidraw", "pele"].every(name =>
  inputs.some(input => input.includes("node_modules/" + name + "/"))
)) {
  throw new Error("El bundle debe incluir el conversor oficial de Mermaid y su motor Pele.");
}
const contents = await readdir(distDirectory, { withFileTypes: true });
if (contents.some((entry) => entry.name === "fonts" || entry.name === "THIRD_PARTY_LICENSES")) {
  throw new Error("La distribución conserva activos auxiliares que Obsidian Community Plugins no instala.");
}
const mainSize = (await stat(path.join(distDirectory, "main.js"))).size;
if (mainSize > syncStandardFileLimit) {
  console.warn("main.js supera los 5 MB de Obsidian Sync Standard. Instala el plugin en cada dispositivo.");
}
console.log(`Auditoría de release superada. main.js: ${(mainSize / 1_000_000).toFixed(2)} MB. Incluye Mermaid y una fuente latina.`);
