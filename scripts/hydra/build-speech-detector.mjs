// Bundles the app's own scripture detector (BibleCacheManager + BibleSearchDetector)
// so the speech audio test can run it in plain Node. Store and drawer imports are
// stubbed because the test passes the Bible in directly.
import path from "node:path"
import { createRequire } from "node:module"

const toolsDir = process.argv[2] || ".hydra-tools"
const require = createRequire(path.resolve(toolsDir, "package.json"))
const esbuild = require("esbuild")

const stubs = {
    "svelte/store": "export const get = () => ({})",
    "../../stores": "export const scriptures = {}",
    "../../components/drawer/bible/scripture": "export const loadJsonBible = async () => null",
    "json-bible/lib/Bible": "export class Bible {}"
}

await esbuild.build({
    stdin: {
        contents: `export { BibleCacheManager } from "./src/frontend/ai/scripture/BibleCacheManager"\nexport { BibleSearchDetector } from "./src/frontend/ai/scripture/BibleSearchDetector"`,
        resolveDir: process.cwd(),
        loader: "ts"
    },
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: "speech-detector.bundle.mjs",
    logLevel: "warning",
    plugins: [
        {
            name: "hydra-stubs",
            setup(build) {
                build.onResolve({ filter: /.*/ }, (args) => (stubs[args.path] !== undefined ? { path: args.path, namespace: "stub" } : undefined))
                build.onLoad({ filter: /.*/, namespace: "stub" }, (args) => ({ contents: stubs[args.path], loader: "js" }))
            }
        }
    ]
})
console.log("Built speech-detector.bundle.mjs")
