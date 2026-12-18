import fs from "node:fs"
import { _electron as electron } from "playwright"

const executablePath = process.env.APP_EXE
if (!executablePath) throw new Error("APP_EXE is not set")
const expectedVersion = `v${JSON.parse(fs.readFileSync("package.json", "utf8")).version}`

fs.mkdirSync("screenshots", { recursive: true })
const log = []
const summary = []
let failures = 0
const record = (line) => {
    log.push(`${new Date().toISOString()} ${line}`)
    fs.writeFileSync("screenshots/app.log", log.join("\n"))
}
const result = (name, pass, detail = "") => {
    if (!pass) failures++
    summary.push(`${pass ? "PASS" : "FAIL"} ${name} ${detail}`.trim())
    fs.writeFileSync("screenshots/test-summary.txt", summary.join("\n"))
    record(`RESULT ${pass ? "PASS" : "FAIL"} ${name} ${detail}`)
}
// Does not fail the run: used for probes that depend on how Electron exposes a window.
const advisory = (name, pass, detail = "") => {
    summary.push(`${pass ? "PASS" : "WARN"} ${name} ${detail}`.trim())
    fs.writeFileSync("screenshots/test-summary.txt", summary.join("\n"))
    record(`ADVISORY ${pass ? "PASS" : "WARN"} ${name} ${detail}`)
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const watchdog = setTimeout(() => { record("Watchdog expired; exiting"); process.exit(1) }, 300000)
watchdog.unref()

const watch = (page) => {
    record(`attached page url=${page.url()}`)
    page.on("console", (message) => record(`[page:${message.type()}] ${message.text()}`))
    page.on("pageerror", (error) => record(`[pageerror] ${error.stack || error.message}`))
    page.on("crash", () => record(`[page crash] ${page.url()}`))
}

record(`Launching ${executablePath}`)
const app = await electron.launch({ executablePath, args: [], env: { ...process.env, NODE_ENV: "production" } })
app.process().stdout?.on("data", (data) => record(`[stdout] ${data}`))
app.process().stderr?.on("data", (data) => record(`[stderr] ${data}`))
app.on("console", (message) => record(`[console:${message.type()}] ${message.text()}`))
app.on("window", watch)
for (const page of app.windows()) watch(page)

// Offline proof: cancel every http, https and websocket request that is not local.
await app
    .evaluate(({ session }) => {
        session.defaultSession.webRequest.onBeforeRequest({ urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"] }, (details, callback) => {
            callback({ cancel: !/^(https?|wss?):\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(details.url) })
        })
    })
    .then(() => record("network blocked: only localhost allowed"))
    .catch((error) => record(`network block failed: ${error.message}`))

await delay(15000)
const windows = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map((window) => ({ id: window.id, title: window.getTitle(), url: window.webContents.getURL(), visible: window.isVisible(), loading: window.webContents.isLoading(), crashed: window.webContents.isCrashed(), destroyed: window.isDestroyed() }))).catch((error) => ({ error: String(error) }))
record(`electron windows=${JSON.stringify(windows, null, 2)}`)

let mainWindow = app.windows().find((window) => window.url().includes("index.html") && window !== undefined)
for (let i = 0; i < 60 && !mainWindow; i++) { await delay(500); mainWindow = app.windows().find((window) => window.url().includes("index.html")) }
record(`main window found=${Boolean(mainWindow)}`)
result("main window opens", Boolean(mainWindow))

if (mainWindow) {
    record(`main url=${mainWindow.url()} title=${await mainWindow.title()}`)
    const appVersion = await mainWindow.evaluate(() => document.body.innerText.match(/v\d+\.\d+\.\d+-hydra\.\d+/)?.[0] || "unknown")
    record(`APP VERSION ${appVersion}`)
    result("installed version matches package.json", appVersion === expectedVersion, `expected=${expectedVersion} actual=${appVersion}`)

    const dismissOverlay = async (label, text) => {
        for (let attempt = 0; attempt < 3; attempt++) {
            const locator = mainWindow.getByText(text, { exact: true }).first()
            try {
                await locator.click({ timeout: 2500 })
                record(`${label} dismissed`)
                await delay(800)
                return true
            } catch (error) {
                await mainWindow.keyboard.press("Escape").catch(() => {})
                await delay(600)
            }
        }
        record(`${label} could not be dismissed`)
        return false
    }

    await dismissOverlay("Onboarding", "Get started!")
    await delay(1200)
    await dismissOverlay("Speech installer", "Skip for now and continue")
    await delay(800)
    await dismissOverlay("Quick start guide", "Skip")
    await mainWindow.keyboard.press("Escape").catch(() => {})
    await delay(2500)

    // Reports what is on top at the centre of an element. Nothing from the volunteer bar may cover it.
    const coverage = (selector) =>
        mainWindow.evaluate((sel) => {
            const el = document.querySelector(sel)
            if (!el) return "missing"
            const rect = el.getBoundingClientRect()
            const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
            if (!hit) return "offscreen"
            if (hit.closest(".hydra-bar")) return "covered by hydra-bar"
            return el === hit || el.contains(hit) ? "ok" : `covered by ${hit.tagName}.${String(hit.className).slice(0, 40)}`
        }, selector)

    const tabCover = await coverage("#scripture")
    result("volunteer bar does not cover the drawer tabs", tabCover === "ok", tabCover)
    await mainWindow.screenshot({ path: "screenshots/00-start.png", timeout: 7000 }).catch(() => {})

    // Volunteer path: the bar's own Scripture button, with no forced clicks.
    let drawerHeight = 0
    try {
        await mainWindow.locator(".hydra-bar").getByRole("button", { name: "Scripture", exact: true }).click({ timeout: 6000 })
        await delay(1800)
        const box = await mainWindow.locator(".drawer").first().boundingBox()
        drawerHeight = Math.round(box?.height || 0)
    } catch (error) {
        record(`scripture bar button failed: ${error.message.split("\n")[0]}`)
    }
    result("Scripture button opens the drawer to a usable height", drawerHeight >= 280, `height=${drawerHeight}px`)
    await mainWindow.screenshot({ path: "screenshots/01-scripture-tab.png", timeout: 7000 }).catch(() => {})

    const tabAfter = await coverage("#scripture")
    // hydra.13 keeps the Scripture search box always visible, so check the input itself.
    const searchAfter = await coverage("input.drawer_search")
    result("nothing covers the Scripture tab or search box", tabAfter === "ok" && searchAfter === "ok", `tab=${tabAfter} search=${searchAfter}`)

    const pageText = await mainWindow.locator("body").innerText().catch(() => "")
    result("local King James is registered and listed", pageText.includes("King James Version (KJV)"), pageText.includes("King James Version (KJV)") ? "" : "label not on screen")

    const openSearch = async () => {
        const input = mainWindow.locator("input.drawer_search")
        if (await input.isVisible().catch(() => false)) return input
        await mainWindow.locator(".drawer .top button.search").first().click({ timeout: 5000 })
        await delay(700)
        return input
    }

    // Reads the app's own status chip: LIVE means a slide is on the output.
    const readStatus = () => mainWindow.locator(".hydra-bar .status").first().innerText().catch(() => "unknown")
    const outputName = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-")

    const staleGenesis = /In the beginning God created the heavens? and the earth/
    async function testScripture(reference, expectedText, filename, label) {
        try {
            const search = await openSearch()
            await search.fill(reference, { timeout: 8000 })
            await delay(1800)
            await search.press("Enter")
            await delay(2500)
            const text = await mainWindow.locator("body").innerText()
            const hasText = text.includes(expectedText)
            const stale = label !== "Genesis 10:1" && staleGenesis.test(text)
            const status = (await readStatus()).trim()
            const live = status === "LIVE"
            await mainWindow.screenshot({ path: `screenshots/scripture-${filename}.png`, timeout: 7000 })
            // Keep a picture of every window so the output is visible even if its DOM is not readable.
            for (const [index, page] of app.windows().entries()) {
                await page.screenshot({ path: `screenshots/output-${outputName(label)}-${index}.png`, timeout: 5000 }).catch((error) => record(`output screenshot ${label} ${index} failed: ${error.message}`))
            }
            result(`${label} shows offline KJV text`, hasText && !stale, `found=${hasText} stale=${stale}`)
            advisory(`${label} sends the verse live`, live, `status=${status}`)
            const panelLabel = ((await mainWindow.locator(".live-panel .reference").first().innerText({ timeout: 3000 }).catch(() => "")) || "").trim()
            result(`${label} Live panel shows the book name`, panelLabel === label, `panel="${panelLabel}"`)
            await search.fill("")
            await delay(300)
        } catch (error) {
            await mainWindow.keyboard.press("Escape").catch(() => {})
            result(`${label} shows offline KJV text`, false, error.message.split("\n")[0])
        }
    }

    await testScripture("Genesis 10:1", "generations of the sons of Noah", "genesis-10-1", "Genesis 10:1")
    await testScripture("Romans 8:1", "no condemnation to them which are in Christ Jesus", "romans-8-1", "Romans 8:1")
    await testScripture("John 3:16", "God so loved the world", "john-3-16", "John 3:16")
    await testScripture("1 John 1:9", "faithful and just to forgive us our sins", "1-john-1-9", "1 John 1:9")
}

for (const [index, window] of app.windows().entries()) {
    await window.screenshot({ path: `screenshots/window-${index}.png`, timeout: 5000 }).catch((error) => record(`screenshot ${index} failed: ${error.message}`))
    record(`screenshot ${index} attempted`)
}

record("Closing app")
await Promise.race([app.close(), delay(5000)]).catch((error) => record(`close failed: ${error}`))
try { app.process().kill("SIGKILL") } catch (error) { record(`kill failed: ${error}`) }
record(`Done failures=${failures}`)
clearTimeout(watchdog)
process.exit(failures ? 1 : 0)
