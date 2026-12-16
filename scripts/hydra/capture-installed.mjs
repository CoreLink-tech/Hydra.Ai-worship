import fs from "node:fs"
import { _electron as electron } from "playwright"

const executablePath = process.env.APP_EXE
if (!executablePath) throw new Error("APP_EXE is not set")

fs.mkdirSync("screenshots", { recursive: true })
const log = []
const record = (line) => {
    log.push(`${new Date().toISOString()} ${line}`)
    fs.writeFileSync("screenshots/app.log", log.join("\n"))
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const watchdog = setTimeout(() => { record("Watchdog expired; exiting"); process.exit(0) }, 180000)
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

await delay(15000)
const windows = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map((window) => ({ id: window.id, title: window.getTitle(), url: window.webContents.getURL(), visible: window.isVisible(), loading: window.webContents.isLoading(), crashed: window.webContents.isCrashed(), destroyed: window.isDestroyed() }))).catch((error) => ({ error: String(error) }))
record(`electron windows=${JSON.stringify(windows, null, 2)}`)

let mainWindow = app.windows().find((window) => window.url().includes("index.html"))
for (let i = 0; i < 60 && !mainWindow; i++) { await delay(500); mainWindow = app.windows().find((window) => window.url().includes("index.html")) }
record(`main window found=${Boolean(mainWindow)}`)

if (mainWindow) {
    record(`main url=${mainWindow.url()} title=${await mainWindow.title()}`)
    const state = await mainWindow.evaluate(() => ({ readyState: document.readyState, body: document.body?.innerText?.slice(0, 3000), hasApi: Boolean(window.api) })).catch((error) => ({ error: String(error) }))
    record(`page state=${JSON.stringify(state, null, 2)}`)
    const appVersion = await mainWindow.evaluate(() => document.body.innerText.match(/v\d+\.\d+\.\d+-hydra\.\d+/)?.[0] || "unknown")
    record(`APP VERSION ${appVersion}`)

    try {
        await mainWindow.getByText("Get started!", { exact: true }).click({ timeout: 5000 })
        record("Onboarding dismissed with Get started")
    } catch (error) {
        await mainWindow.keyboard.press("Escape").catch(() => {})
        record(`Onboarding dismiss fallback: ${error.message}`)
    }
    await delay(1800)

    try {
        await mainWindow.getByText("Skip", { exact: true }).click({ timeout: 3000 })
        record("Quick start guide dismissed with Skip")
    } catch (error) {
        await mainWindow.keyboard.press("Escape").catch(() => {})
        record(`Quick start dismiss fallback: ${error.message}`)
    }
    await delay(1000)

    try {
        await mainWindow.getByText("Skip for now and continue", { exact: true }).click({ timeout: 3000 })
        record("Speech installer dismissed")
    } catch (error) {
        await mainWindow.keyboard.press("Escape").catch(() => {})
        record(`Speech installer dismiss fallback: ${error.message}`)
    }
    await delay(600)

    async function testScripture(reference, expected, filename) {
        try {
            await mainWindow.locator("#scripture").click({ timeout: 5000 })
            await delay(500)
            await mainWindow.keyboard.press("Control+f")
            const search = mainWindow.locator("input.drawer_search")
            await search.fill(reference)
            await delay(1200)
            await search.press("Enter")
            await delay(1800)
            const text = await mainWindow.locator("body").innerText()
            const found = text.includes(expected)
            record(`SCRIPTURE ${reference}: expected=${expected} found=${found}`)
            await mainWindow.screenshot({ path: `screenshots/scripture-${filename}.png`, timeout: 7000 })
            await search.fill("")
            await delay(300)
        } catch (error) {
            record(`SCRIPTURE ${reference}: FAILED ${error.message}`)
        }
    }

    await testScripture("Genesis 10 1", "Genesis 10:1", "genesis-10-1")
    await testScripture("Romans 8 1", "Romans 8:1", "romans-8-1")
    await testScripture("John 3 16", "John 3:16", "john-3-16")
    await testScripture("1 John 1 9", "1 John 1:9", "1-john-1-9")
}

for (const [index, window] of app.windows().entries()) {
    await window.screenshot({ path: `screenshots/window-${index}.png`, timeout: 5000 }).catch((error) => record(`screenshot ${index} failed: ${error.message}`))
    record(`screenshot ${index} attempted`)
}

record("Closing app")
await Promise.race([app.close(), delay(5000)]).catch((error) => record(`close failed: ${error}`))
try { app.process().kill("SIGKILL") } catch (error) { record(`kill failed: ${error}`) }
record("Done")
clearTimeout(watchdog)
process.exit(0)
