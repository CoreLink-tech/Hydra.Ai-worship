// Release gate for the in-app update test: every check must be present and PASS.
import fs from "node:fs"

const required = [
    "release build has latest.yml",
    "test update build has latest.yml",
    "installed app points at the Hydra releases",
    "installed app starts at the release version",
    "Updates page opens from the volunteer bar",
    "Check for updates finds the newer version",
    "Download update finishes and offers Install",
    "start phase pressed Install",
    "installer replaced the app in place (no uninstall)",
    "Hydra opened again by itself after the update",
    "only one installed copy",
    "settings kept through the update",
    "updated app shows the new version"
]
const file = "screenshots/update-test-summary.txt"
const lines = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n") : []
let ok = true
for (const name of required) {
    const line = lines.find((l) => l.startsWith(`PASS ${name}`) || l.startsWith(`FAIL ${name}`))
    const pass = Boolean(line?.startsWith("PASS"))
    if (!pass) ok = false
    console.log(`${pass ? "PASS" : "MISSING/FAIL"} ${name}${line ? "" : " (not run)"}`)
}
const failed = lines.filter((l) => l.startsWith("FAIL"))
if (failed.length) ok = false
failed.forEach((l) => console.log(l))
console.log(ok ? "UPDATE TEST: PASS" : "UPDATE TEST: FAIL")
process.exit(ok ? 0 : 1)
