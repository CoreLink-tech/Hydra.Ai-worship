// End-to-end proof of the in-app Updates page on the CI Windows runner:
// the installed app finds a newer build on a local server, downloads it, saves, closes,
// installs over itself without an uninstall, opens again, and keeps its settings.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import path from "node:path"
import { _electron as electron } from "playwright"

const executablePath = process.env.APP_EXE
const updateDir = process.env.UPDATE_DIR || "dist-update"
const testVersion = process.env.TEST_VERSION
if (!executablePath || !testVersion) throw new Error("APP_EXE and TEST_VERSION must be set")
const currentVersion = JSON.parse(fs.readFileSync("package.json", "utf8")).version

fs.mkdirSync("screenshots", { recursive: true })
const phase = process.argv[2] === "verify" ? "verify" : "start"
const summaryFile = "screenshots/update-test-summary.txt"
const stateFile = "screenshots/update-state.json"
const log = fs.existsSync("screenshots/update-test.log") && phase === "verify" ? [fs.readFileSync("screenshots/update-test.log", "utf8")] : []
const summary = fs.existsSync(summaryFile) && phase === "verify" ? [fs.readFileSync(summaryFile, "utf8").trim()].filter(Boolean) : []
let failures = 0
const record = (line) => {
    log.push(`${new Date().toISOString()} ${line}`)
    fs.writeFileSync("screenshots/update-test.log", log.join("\n"))
}
const result = (name, pass, detail = "") => {
    if (!pass) failures++
    summary.push(`${pass ? "PASS" : "FAIL"} ${name} ${detail}`.trim())
    fs.writeFileSync(summaryFile, summary.join("\n"))
    record(`RESULT ${pass ? "PASS" : "FAIL"} ${name} ${detail}`)
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const watchdog = setTimeout(() => {
    record("Watchdog expired; exiting")
    process.exit(1)
}, 900000)
watchdog.unref()

const finish = () => {
    record(`Done ${phase} failures=${failures}`)
    clearTimeout(watchdog)
    process.exit(failures ? 1 : 0)
}

// Version of the installed app, read from its own package.json inside resources/app.asar.
const asarModule = await import("@electron/asar").catch(() => null)
const asar = asarModule?.default || asarModule
const asarPath = path.join(path.dirname(executablePath), "resources", "app.asar")
const exeVersion = () => {
    try {
        return JSON.parse(asar.extractFile(asarPath, "package.json").toString("utf8")).version
    } catch (error) {
        return `unreadable (${String(error.message || error).split("\n")[0]})`
    }
}
const runningCount = () => {
    try {
        const out = execFileSync("tasklist", ["/FI", "IMAGENAME eq Hydra.AI Worship.exe", "/FO", "CSV", "/NH"], { encoding: "utf8" })
        return out.split("\n").filter((line) => line.includes("Hydra.AI Worship.exe")).length
    } catch {
        return -1
    }
}
const killAll = () => {
    try {
        execFileSync("taskkill", ["/F", "/T", "/IM", "Hydra.AI Worship.exe"], { stdio: "ignore" })
    } catch {}
}

async function launch(env = {}) {
    const app = await electron.launch({ executablePath, args: [], env: { ...process.env, NODE_ENV: "production", ...env } })
    app.process().stdout?.on("data", (data) => record(`[stdout] ${String(data).trim()}`))
    app.process().stderr?.on("data", (data) => record(`[stderr] ${String(data).trim()}`))
    let main = null
    for (let i = 0; i < 120 && !main; i++) {
        main = app.windows().find((w) => w.url().includes("index.html"))
        if (!main) await delay(500)
    }
    if (main) main.on("console", (m) => record(`[page:${m.type()}] ${m.text()}`))
    await delay(12000)
    for (const text of ["Get started!", "Skip for now and continue", "Skip"]) {
        await main
            ?.getByText(text, { exact: true })
            .first()
            .click({ timeout: 2000 })
            .catch(() => {})
        await delay(700)
    }
    await main?.keyboard.press("Escape").catch(() => {})
    await delay(1500)
    return { app, main }
}

if (phase === "start") {
    // 1. Both builds must carry the update file the app reads.
    const readYml = (dir) => (fs.existsSync(path.join(dir, "latest.yml")) ? fs.readFileSync(path.join(dir, "latest.yml"), "utf8") : "")
    const mainYml = readYml("dist")
    const testYml = readYml(updateDir)
    result("release build has latest.yml", mainYml.includes(`version: ${currentVersion}`), mainYml.split("\n")[0] || "missing")
    result("test update build has latest.yml", testYml.includes(`version: ${testVersion}`), testYml.split("\n")[0] || "missing")
    const appUpdateYml = path.join(path.dirname(executablePath), "resources", "app-update.yml")
    const appUpdateText = fs.existsSync(appUpdateYml) ? fs.readFileSync(appUpdateYml, "utf8") : ""
    result("installed app points at the Hydra releases", appUpdateText.includes("CoreLink-tech/Hydra.Ai-worship") && !/freeshow/i.test(appUpdateText), appUpdateText.replace(/\s+/g, " ").trim() || "missing app-update.yml")
    if (!testYml) finish()

    // 2. Local update server (the app only accepts a 127.0.0.1 override).
    const server = http.createServer((req, res) => {
        const name = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "")
        const file = path.join(updateDir, path.basename(name))
        record(`server ${req.method} ${req.url}`)
        if (!name || !fs.existsSync(file)) {
            res.writeHead(404)
            res.end()
            return
        }
        res.writeHead(200, { "Content-Length": fs.statSync(file).size })
        fs.createReadStream(file).pipe(res)
    })
    await new Promise((resolve) => server.listen(8765, "127.0.0.1", resolve))
    const feed = "http://127.0.0.1:8765/"

    result("installed app starts at the release version", exeVersion() === currentVersion, `exe=${exeVersion()}`)

    // 3. First run: put a marker in the user data so we can prove settings survive.
    const first = await launch({ HYDRA_UPDATE_URL: feed })
    const userData = await first.app.evaluate(({ app }) => app.getPath("userData")).catch(() => "")
    const marker = path.join(userData, "hydra-update-marker.txt")
    const settingsFile = path.join(userData, "settings.json")
    if (userData) fs.writeFileSync(marker, `kept ${Date.now()}`)
    const settingsBefore = fs.existsSync(settingsFile)
    record(`userData=${userData} settings exists=${fs.existsSync(settingsFile)}`)
    result("main window opens", Boolean(first.main))
    if (!first.main) finish()
    const page = first.main

    let message = ""
    let installClicked = false
    const readMessage = () =>
        page
            .locator("[data-testid=update-message]")
            .first()
            .innerText({ timeout: 1000 })
            .catch(() => "")
    try {
        await page.locator("[data-testid=hydra-updates-button]").click({ timeout: 8000 })
        await delay(1500)
        const shown = await page.locator("[data-testid=update-current]").innerText({ timeout: 5000 })
        result("Updates page opens from the volunteer bar", shown === `v${currentVersion}`, `shows=${shown}`)
        await page.screenshot({ path: "screenshots/update-0-page.png" }).catch(() => {})

        await page.locator("[data-testid=update-check]").click({ timeout: 5000 })
        for (let i = 0; i < 60; i++) {
            message = await readMessage()
            if (/Update available|latest version|internet|Could not|published|damaged/i.test(message)) break
            await delay(1000)
        }
        await page.screenshot({ path: "screenshots/update-1-found.png" }).catch(() => {})
        result("Check for updates finds the newer version", message.includes(`Update available: v${testVersion}`), `message="${message}"`)

        await page.locator("[data-testid=update-download]").click({ timeout: 5000 })
        let ready = false
        for (let i = 0; i < 600 && !ready; i++) {
            ready = await page
                .locator("[data-testid=update-install]")
                .isVisible()
                .catch(() => false)
            if (!ready) {
                message = await readMessage()
                if (i % 10 === 0) record(`download: ${message}`)
                if (/damaged|Could not|internet/i.test(message)) break
                await delay(1000)
            }
        }
        await page.screenshot({ path: "screenshots/update-2-downloaded.png" }).catch(() => {})
        result("Download update finishes and offers Install", ready, `message="${await readMessage()}"`)

        // save the state first: this process may not survive the app closing for the install
        fs.writeFileSync(stateFile, JSON.stringify({ userData, marker, settingsFile, settingsBefore, installClicked: ready }))
        record("Pressing Install and restart")
        await page.locator("[data-testid=update-install]").click({ timeout: 5000 })
        record("Install and restart clicked")
        installClicked = true
    } catch (error) {
        result("Updates page flow", false, error.message.split("\n")[0])
        await page.screenshot({ path: "screenshots/update-error.png" }).catch(() => {})
    }

    if (!installClicked) fs.writeFileSync(stateFile, JSON.stringify({ userData, marker, settingsFile, settingsBefore, installClicked }))
    await delay(3000)
    server.close()
    finish()
}
if (phase === "verify") {
    const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, "utf8")) : {}
    const { marker = "", settingsFile = "", settingsBefore = false } = state
    result("start phase pressed Install", state.installClicked === true)
    // 4. The app must save, close, and the installer must replace it in place and start it again.

    let newVersion = ""
    for (let i = 0; i < 180; i++) {
        newVersion = exeVersion()
        if (newVersion === testVersion) break
        await delay(1000)
    }
    result("installer replaced the app in place (no uninstall)", newVersion === testVersion, `exe=${newVersion}`)

    let relaunched = 0
    for (let i = 0; i < 60 && relaunched < 1; i++) {
        relaunched = runningCount()
        if (relaunched < 1) await delay(1000)
    }
    result("Hydra opened again by itself after the update", relaunched > 0, `processes=${relaunched}`)

    const copies = []
    const walk = (dir, depth = 0) => {
        if (depth > 3 || !fs.existsSync(dir)) return
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name)
            if (entry.isDirectory()) walk(full, depth + 1)
            else if (entry.name === "Hydra.AI Worship.exe") copies.push(full)
        }
    }
    walk(path.join(process.env.LOCALAPPDATA || "", "Programs"))
    result("only one installed copy", copies.length === 1, copies.join(" | "))

    killAll()
    await delay(3000)

    // 5. Open the updated app: new version on screen, settings and marker still there.
    result("settings kept through the update", fs.existsSync(marker) && (!settingsBefore || fs.existsSync(settingsFile)), `marker=${fs.existsSync(marker)} settings before=${settingsBefore} after=${fs.existsSync(settingsFile)}`)
    try {
        const second = await launch()
        const text =
            (await second.main
                ?.locator("body")
                .innerText()
                .catch(() => "")) || ""
        result("updated app shows the new version", text.includes(`v${testVersion}`), `found=${text.includes(`v${testVersion}`)}`)
        await second.main?.screenshot({ path: "screenshots/update-3-after.png" }).catch(() => {})
        await Promise.race([second.app.close(), delay(5000)]).catch(() => {})
    } catch (error) {
        result("updated app opens", false, error.message.split("\n")[0])
    }
    killAll()
    finish()
}
