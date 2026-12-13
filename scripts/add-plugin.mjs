#!/usr/bin/env node
/**
 * 1-command CLI to scaffold and validate a new cross-platform `.msync-src.json` plugin bundle
 * from any supported multisrc template (`mangathemesia`, `madara`, `heancms`, `iken`, `mangabox`,
 * `wpcomics`, `liliana`, `foolslide`, `fmreader`).
 *
 * Example:
 *   npm run add:plugin -- --template mangathemesia --name "My Site" --url https://site.example --lang id
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validatePluginBundle } from "./build-repo.mjs";
import {
  SUPPORTED_TEMPLATES,
  buildPluginFromTemplate,
  slugifyPluginId,
} from "./templates.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_OUT_DIR = path.resolve(__dirname, "..", "plugins");

function parseArgs(argv) {
  const opts = {
    template: "",
    name: "",
    url: "",
    apiUrl: "",
    lang: "en",
    pluginId: "",
    isNsfw: false,
    extraHosts: [],
    outDir: DEFAULT_OUT_DIR,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--template") opts.template = argv[++i] || "";
    else if (a === "--name") opts.name = argv[++i] || "";
    else if (a === "--url" || a === "--base-url") opts.url = argv[++i] || "";
    else if (a === "--api-url") opts.apiUrl = argv[++i] || "";
    else if (a === "--lang") opts.lang = argv[++i] || "en";
    else if (a === "--id" || a === "--plugin-id") opts.pluginId = argv[++i] || "";
    else if (a === "--nsfw") opts.isNsfw = true;
    else if (a === "--extra-hosts") {
      opts.extraHosts = String(argv[++i] || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (a === "--out-dir") opts.outDir = path.resolve(argv[++i] || DEFAULT_OUT_DIR);
  }
  return opts;
}

export function scaffoldPluginFile(opts) {
  if (!opts.template || !opts.name || !opts.url) {
    throw new Error(
      `Missing required flags.\nUsage: npm run add:plugin -- --template <${SUPPORTED_TEMPLATES.join("|")}> --name "<Name>" --url https://... [--lang en] [--api-url https://...] [--extra-hosts cdn.example.org] [--nsfw]`,
    );
  }
  const plugin = buildPluginFromTemplate(opts.template, {
    pluginId: opts.pluginId || slugifyPluginId(opts.lang, opts.name),
    name: opts.name,
    baseUrl: opts.url,
    apiUrl: opts.apiUrl || undefined,
    lang: opts.lang,
    isNsfw: opts.isNsfw,
    extraHosts: opts.extraHosts,
  });
  validatePluginBundle(plugin, `${plugin.manifest.pluginId}.msync-src.json`);
  fs.mkdirSync(opts.outDir, { recursive: true });
  const fileName = `${plugin.manifest.pluginId}.msync-src.json`;
  const targetPath = path.join(opts.outDir, fileName);
  fs.writeFileSync(targetPath, JSON.stringify(plugin, null, 2) + "\n", "utf8");
  return { plugin, targetPath };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const { plugin, targetPath } = scaffoldPluginFile(opts);
    console.log(`Created validated plugin "${plugin.manifest.name}" (${plugin.manifest.pluginId}) -> ${targetPath}`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
