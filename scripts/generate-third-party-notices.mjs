import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const metadata = JSON.parse(await readFile(path.join(projectDirectory, "build-meta.json"), "utf8"));
const supplementalDirectory = path.join(projectDirectory, "THIRD_PARTY_LICENSES");
const noticeName = /^(?:licen[cs]e|copying|notice|copyright|ofl)(?:$|[. _-])/i;

async function readNotice(file) {
  return (await readFile(file, "utf8")).replace(/\r\n/g, "\n").trim();
}

function packageRootFromInput(input) {
  const normalized = path.resolve(projectDirectory, input).replaceAll("\\", "/");
  const marker = "/node_modules/";
  const index = normalized.lastIndexOf(marker);
  if (index === -1) return null;

  const prefix = normalized.slice(0, index + marker.length);
  const segments = normalized.slice(prefix.length).split("/");
  const name = segments.slice(0, segments[0].startsWith("@") ? 2 : 1);
  return path.resolve(prefix + name.join("/"));
}

async function packageNotices(root, name) {
  const entries = await readdir(root, { withFileTypes: true });
  const files = entries.filter(entry => entry.isFile() && noticeName.test(entry.name))
    .map(entry => path.join(root, entry.name)).sort();
  if (files.length === 0 && name.startsWith("@radix-ui/")) {
    files.push(path.join(projectDirectory, "node_modules", "radix-ui", "LICENSE"));
  }
  if (files.length === 0 && name === "react-remove-scroll-bar") {
    files.push(path.join(supplementalDirectory, "react-remove-scroll-bar.txt"));
  }
  if (files.length === 0) throw new Error("Missing bundled license text for " + name);
  return Promise.all(files.map(readNotice));
}

const packageRoots = new Set();
for (const output of Object.values(metadata.outputs)) {
  for (const [input, item] of Object.entries(output.inputs)) {
    const root = item.bytesInOutput && packageRootFromInput(input);
    if (root) packageRoots.add(root);
  }
}

const packages = await Promise.all([...packageRoots].map(async root => {
  const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
  const notices = await packageNotices(root, pkg.name);
  const license = pkg.license ?? pkg.licenses;
  const url = pkg.homepage || (typeof pkg.repository === "string" ? pkg.repository : pkg.repository?.url);
  return {
    name: pkg.name,
    version: pkg.version,
    license: typeof license === "string" ? license : license ? JSON.stringify(license) : "See license text below",
    url: url?.replace(/^git\+/, "").replace(/\.git$/, ""),
    notices
  };
}));

// Excalidraw's published editor already contains the font subsetter. The
// Excalifont asset is embedded separately by copy-assets.mjs.
packages.push(
  {
    name: "Excalifont",
    version: "1.000 (Latin subset)",
    license: "OFL-1.1",
    url: "https://plus.excalidraw.com/excalifont",
    notices: [await readNotice(path.join(supplementalDirectory, "Excalifont.txt"))]
  },
  {
    name: "HarfBuzz and harfbuzzjs",
    version: "harfbuzzjs 0.3.6",
    license: "Old MIT, MIT, Apache-2.0",
    url: "https://github.com/harfbuzz/harfbuzzjs/tree/v0.3.6",
    notices: await Promise.all(["HarfBuzz.txt", "harfbuzzjs.txt", "Apache-2.0.txt"]
      .map(file => readNotice(path.join(supplementalDirectory, file))))
  }
);
packages.sort((a, b) => {
  const left = a.name + "@" + a.version;
  const right = b.name + "@" + b.version;
  return left < right ? -1 : Number(left > right);
});

const notices = new Map();
for (const pkg of packages) {
  for (const text of new Set(pkg.notices)) {
    if (!text) throw new Error("Empty license text for " + pkg.name);
    if (!notices.has(text)) notices.set(text, []);
    notices.get(text).push(pkg.name + " " + pkg.version);
  }
}

const rows = packages.map(pkg => {
  const project = pkg.url ? "[" + pkg.name + "](" + pkg.url + ")" : pkg.name;
  return "| " + project + " | " + pkg.version + " | " + pkg.license + " |";
});
const licenseSections = [...notices].flatMap(([text, projects]) => [
  "", "### " + projects.join(", "), "", "~~~~text", text, "~~~~"
]);
const notice = [
  "# Third-party notices",
  "",
  "Just Simple Excalidraw bundles the software and assets listed below.",
  "This file is generated from the production build and the upstream license texts.",
  "",
  "| Project | Version | License |",
  "| --- | --- | --- |",
  ...rows,
  "",
  "## License texts",
  ...licenseSections,
  ""
].join("\n");

await writeFile(path.join(projectDirectory, "THIRD_PARTY_NOTICES.md"), notice, "utf8");
console.log("Third-party licenses collected for " + packages.length + " bundled projects and assets.");
