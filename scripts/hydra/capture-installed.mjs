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

record(`Launching ${executablePath}`)
const app = await electron.launch({ executablePath, args: [], env: { ...process.env, NODE_ENV: "production" } })
app.process().stdout?.on("data", (data) => record(`[stdout] ${data}`))
app.process().stderr?.on("data", (data) => record(`[stderr] ${data}`))
app.on("console", (message) => record(`[console:${message.type()}] ${message.text()}`))

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
await delay(15000)

for (const window of app.windows()) {
    record(`window url=${window.url()} title=${await window.title()}`)
    window.on("console", (message) => record(`[page:${message.type()}] ${message.text()}`))
    window.on("pageerror", (error) => record(`[pageerror] ${error.stack || error.message}`))
}

let mainWindow = app.windows().find((window) => window.url().includes("index.html"))
for (let i = 0; i < 60 && !mainWindow; i++) {
    await delay(500)
    mainWindow = app.windows().find((window) => window.url().includes("index.html"))
}

record(`main window found=${Boolean(mainWindow)} after wait`)
if (mainWindow) {
    record(`main url=${mainWindow.url()} title=${await mainWindow.title()}`)
    await mainWindow.screenshot({ path: "screenshots/main-window.png" })
    const state = await mainWindow.evaluate(() => ({
        readyState: document.readyState,
        body: document.body?.innerText?.slice(0, 2000),
        hasApi: Boolean(window.api),
        html: document.documentElement?.outerHTML?.slice(0, 4000)
    })).catch((error) => ({ error: String(error) }))
    record(`page state=${JSON.stringify(state, null, 2)}`)
}

for (const [index, window] of app.windows().entries()) {
    await window.screenshot({ path: `screenshots/window-${index}.png` }).catch((error) => record(`screenshot ${index} failed: ${error}`))
}

record("Closing app")
await Promise.race([app.close(), delay(5000)]).catch(() => {})
record("Done")
