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
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const watchdog = setTimeout(() => { record("Watchdog expired; exiting"); process.exit(1) }, 240000)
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
result("main window opens", Boolean(mainWindow))

if (mainWindow) {
    record(`main url=${mainWindow.url()} title=${await mainWindow.title()}`)
    const state = await mainWindow.evaluate(() => ({ readyState: document.readyState, body: document.body?.innerText?.slice(0, 3000), hasApi: Boolean(window.api) })).catch((error) => ({ error: String(error) }))
    record(`page state=${JSON.stringify(state, null, 2)}`)
    const appVersion = await mainWindow.evaluate(() => document.body.innerText.match(/v\d+\.\d+\.\d+-hydra\.\d+/)?.[0] || "unknown")
    record(`APP VERSION ${appVersion}`)
    result("installed version matches package.json", appVersion === expectedVersion, `expected=${expectedVersion} actual=${appVersion}`)

    const tryClick = async (label, locator, timeout) => {
        try {
            await locator.click({ timeout })
            record(`${label} dismissed`)
        } catch (error) {
            await mainWindow.keyboard.press("Escape").catch(() => {})
            record(`${label} dismiss fallback: ${error.message.split("\n")[0]}`)
        }
    }

    await tryClick("Onboarding", mainWindow.getByText("Get started!", { exact: true }), 5000)
    await delay(1500)
    await tryClick("Speech installer", mainWindow.getByText("Skip for now and continue", { exact: true }), 4000)
    await delay(800)
    await tryClick("Quick start guide", mainWindow.getByText("Skip", { exact: true }), 3000)
    await delay(800)

    try {
        await mainWindow.locator("#scripture").click({ timeout: 5000 })
        await delay(700)
        await mainWindow.getByText("King James", { exact: false }).first().click({ timeout: 5000 })
        await delay(2000)
        result("King James selected", true)
    } catch (error) {
        result("King James selected", false, error.message.split("\n")[0])
    }

    const staleGenesis = /In the beginning God created the heavens? and the earth/
    async function testScripture(reference, expectedText, filename, label) {
        try {
            await mainWindow.locator("#scripture").click({ timeout: 5000 })
            await delay(500)
            await mainWindow.keyboard.press("Control+f")
            const search = mainWindow.locator("input.drawer_search")
            await search.fill(reference)
            await delay(1500)
            await search.press("Enter")
            await delay(2000)
            const text = await mainWindow.locator("body").innerText()
            const hasText = text.includes(expectedText)
            const stale = label !== "Genesis 10:1" && staleGenesis.test(text)
            let liveOutput = false
            for (const page of app.windows()) {
                if (page === mainWindow) continue
                const other = await page.evaluate(() => document.body?.innerText || "").catch(() => "")
                if (other.includes(expectedText)) liveOutput = true
            }
            await mainWindow.screenshot({ path: `screenshots/scripture-${filename}.png`, timeout: 7000 })
            record(`SCRIPTURE ${reference}: expected=${label} found=${hasText} stale=${stale} liveOutputReadable=${liveOutput}`)
            result(`${label} shows KJV verse text`, hasText && !stale, `found=${hasText} stale=${stale} liveOutputReadable=${liveOutput}`)
            await search.fill("")
            await delay(300)
        } catch (error) {
            result(`${label} shows KJV verse text`, false, error.message.split("\n")[0])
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
