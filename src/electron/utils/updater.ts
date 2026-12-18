// Hydra.AI Worship: in-app updates from the Hydra GitHub releases (never upstream FreeShow).
// Nothing is checked, downloaded or installed unless the user presses a button on the Updates page.
import { app } from "electron"
import { autoUpdater } from "electron-updater"
import { isProd } from ".."
import { Main } from "../../types/IPC/Main"
import type { HydraUpdateRequest, HydraUpdateStatus } from "../../types/IPC/Main"
import { sendMain } from "../IPC/main"

export const HYDRA_RELEASES_FEED = "https://github.com/CoreLink-tech/Hydra.Ai-worship/releases/latest/download"

let status: HydraUpdateStatus = { state: "idle", currentVersion: "" }
let configured = false
let installRequested = false

// Only a local test server may replace the feed (used by the release workflow's update test).
function feedOverride(): string | null {
    const url = process.env.HYDRA_UPDATE_URL || ""
    return /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url) ? url : null
}

function setStatus(next: Partial<HydraUpdateStatus>) {
    status = { ...status, ...next, currentVersion: app.getVersion() }
    sendMain(Main.HYDRA_UPDATE_STATUS, status)
    return status
}

function configure() {
    if (configured) return
    configured = true

    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = false
    autoUpdater.allowDowngrade = false
    // old installers are not kept next to the newest release, so always download the full installer
    autoUpdater.disableDifferentialDownload = true
    autoUpdater.logger = console

    const override = feedOverride()
    if (override) autoUpdater.setFeedURL({ provider: "generic", url: override, channel: "latest" })

    autoUpdater.on("download-progress", (p) => setStatus({ state: "downloading", percent: Math.round(p.percent || 0), transferred: p.transferred, total: p.total }))
    autoUpdater.on("update-downloaded", (info) => setStatus({ state: "downloaded", percent: 100, latestVersion: info.version }))
    autoUpdater.on("error", (err) => {
        if (status.state === "installing") return
        setStatus({ state: "error", error: friendlyError(err) })
    })
}

function friendlyError(err: any): string {
    const message = String(err?.message || err || "")
    if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ENETUNREACH|EAI_AGAIN|net::ERR_INTERNET_DISCONNECTED|net::ERR_NAME_NOT_RESOLVED/i.test(message)) return "No internet connection. Connect to the internet and try again."
    if (/ERR_UPDATER_CHANNEL_FILE_NOT_FOUND|404/.test(message)) return "No Hydra update has been published yet."
    if (/sha512 checksum mismatch/i.test(message)) return "The download was damaged. Please try again."
    return message.split("\n")[0].slice(0, 300) || "Could not check for updates."
}

async function check(): Promise<HydraUpdateStatus> {
    if (!isProd) return setStatus({ state: "error", error: "Updates only work in the installed app." })
    configure()
    setStatus({ state: "checking", error: undefined, percent: undefined })
    try {
        const result = await autoUpdater.checkForUpdates()
        const latestVersion = result?.updateInfo?.version || ""
        const notes = releaseNotes(result?.updateInfo?.releaseNotes)
        if (result?.isUpdateAvailable) return setStatus({ state: "available", latestVersion, notes })
        return setStatus({ state: "uptodate", latestVersion: latestVersion || app.getVersion(), notes: "" })
    } catch (err) {
        return setStatus({ state: "error", error: friendlyError(err) })
    }
}

function releaseNotes(notes: any): string {
    if (!notes) return ""
    if (typeof notes === "string") return notes
    if (Array.isArray(notes)) return notes.map((n) => n?.note || "").join("\n")
    return ""
}

async function download(): Promise<HydraUpdateStatus> {
    configure()
    if (status.state !== "available" && status.state !== "error") return status
    if (status.state === "error") {
        const checked = await check()
        if (checked.state !== "available") return checked
    }
    setStatus({ state: "downloading", percent: 0, error: undefined })
    try {
        await autoUpdater.downloadUpdate()
        return setStatus({ state: "downloaded", percent: 100 })
    } catch (err) {
        return setStatus({ state: "error", error: friendlyError(err) })
    }
}

// Save and close the app the normal way; the installer runs from exitApp once everything is saved.
function install(): HydraUpdateStatus {
    if (status.state !== "downloaded") return status
    installRequested = true
    setStatus({ state: "installing" })
    // same as closing the window normally: the app saves first, then exitApp runs the installer
    sendMain(Main.CLOSE, true)
    return status
}

// Called by exitApp after saving. Returns true when the update installer has taken over.
export function runPendingUpdateInstall(): boolean {
    if (!installRequested) return false
    installRequested = false
    try {
        // silent install over the existing copy, then start Hydra again
        autoUpdater.quitAndInstall(true, true)
        return true
    } catch (err) {
        console.error("Could not start the update installer:", err)
        return false
    }
}

export function getUpdateStatus(): HydraUpdateStatus {
    return { ...status, currentVersion: app.getVersion() }
}

export async function hydraUpdate(request: HydraUpdateRequest): Promise<HydraUpdateStatus> {
    if (request?.action === "check") return check()
    if (request?.action === "download") return download()
    if (request?.action === "install") return install()
    return setStatus({})
}

// Upstream FreeShow auto-update is never used in Hydra.
export default async function checkForUpdates(): Promise<void> {
    return
}
