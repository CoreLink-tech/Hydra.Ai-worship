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

await delay(15000)
const windows = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map((window) => ({ id: window.id, title: window.getTitle(), url: window.webContents.getURL(), visible: window.isVisible(), loading: window.webContents.isLoading(), crashed: window.webContents.isCrashed(), destroyed: window.isDestroyed() }))).catch((error) => ({ error: String(error) }))
record(`electron windows=${JSON.stringify(windows, null, 2)}`)

let mainWindow = app.windows().find((window) => window.url().includes("index.html"))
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
                try {
                    await locator.click({ timeout: 2500, force: true })
                    record(`${label} dismissed with force`)
                    await delay(800)
                    return true
                } catch (inner) {
                    await mainWindow.keyboard.press("Escape").catch(() => {})
                    await delay(600)
                }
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
    await delay(1000)

    // The drawer starts collapsed. Clicking the bar opens it so the Bible list and search field render.
    const openDrawer = async () => {
        const sections = mainWindow.locator(".drawer .content")
        for (let attempt = 1; attempt <= 3; attempt++) {
            const visible = await sections.first().isVisible().catch(() => false)
            if (visible) return true
            record(`drawer closed, opening (attempt ${attempt})`)
            await mainWindow.locator(".drawer .top").first().click({ timeout: 3000, force: true }).catch(() => {})
            await delay(900)
        }
        return await sections.first().isVisible().catch(() => false)
    }

    const drawerOpen = await openDrawer()
    record(`DRAWER OPEN ${drawerOpen}`)
    await mainWindow.screenshot({ path: "screenshots/00-start.png", timeout: 7000 }).catch(() => {})

    let tabOpen = false
    for (let attempt = 1; attempt <= 3 && !tabOpen; attempt++) {
        const tab = mainWindow.locator("#scripture")
        try {
            await tab.scrollIntoViewIfNeeded({ timeout: 3000 })
            await tab.click({ timeout: 4000, force: true })
            await delay(1000)
            await openDrawer()
            await delay(800)
            tabOpen = await mainWindow.locator(".drawer .content").first().isVisible().catch(() => false)
            record(`scripture tab attempt ${attempt}, drawer content visible=${tabOpen}`)
        } catch (error) {
            record(`scripture tab attempt ${attempt} failed: ${error.message.split("\n")[0]}`)
            await mainWindow.keyboard.press("Escape").catch(() => {})
            await delay(700)
        }
    }
    result("scripture tab opens", tabOpen)
    await mainWindow.screenshot({ path: "screenshots/01-scripture-tab.png", timeout: 7000 }).catch(() => {})

    // Choose King James from the Bible list, then confirm the info panel shows it.
    let kjvSelected = false
    if (tabOpen) {
        for (let attempt = 1; attempt <= 3 && !kjvSelected; attempt++) {
            try {
                const kjv = mainWindow.getByText("King James", { exact: false }).first()
                await kjv.scrollIntoViewIfNeeded({ timeout: 3000 })
                await kjv.click({ timeout: 4000, force: true })
                await delay(1800)
                const info = await mainWindow.locator(".drawer .right").innerText().catch(() => "")
                kjvSelected = /King James/i.test(info)
                record(`select King James attempt ${attempt}, info=${kjvSelected} (${info.slice(0, 80).replace(/\n/g, " ")})`)
            } catch (error) {
                record(`select King James attempt ${attempt} failed: ${error.message.split("\n")[0]}`)
                await openDrawer()
                await delay(700)
            }
        }
    }
    result("King James is the selected Bible", kjvSelected)

    // The search box only exists once the search button is pressed, so click it instead of using Ctrl+F.
    const openSearch = async () => {
        const input = mainWindow.locator("input.drawer_search")
        if (await input.isVisible().catch(() => false)) return input
        const button = mainWindow.locator(".top button.search").first()
        await button.click({ timeout: 4000, force: true }).catch(() => {})
        await delay(700)
        return input
    }

    const staleGenesis = /In the beginning God created the heavens? and the earth/
    async function testScripture(reference, expectedText, filename, label) {
        if (!tabOpen) {
            result(`${label} shows KJV verse text`, false, "scripture tab never opened")
            return
        }
        try {
            await openDrawer()
            const search = await openSearch()
            await search.fill(reference, { timeout: 8000 })
            await delay(1800)
            await search.press("Enter")
            await delay(2200)
            const text = await mainWindow.locator("body").innerText()
            const hasText = text.includes(expectedText)
            const stale = label !== "Genesis 10:1" && staleGenesis.test(text)
            await mainWindow.screenshot({ path: `screenshots/scripture-${filename}.png`, timeout: 7000 })
            record(`SCRIPTURE ${reference}: found=${hasText} stale=${stale}`)
            result(`${label} shows KJV verse text`, hasText && !stale, `found=${hasText} stale=${stale}`)
            await search.fill("")
            await delay(300)
        } catch (error) {
            await mainWindow.keyboard.press("Escape").catch(() => {})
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
