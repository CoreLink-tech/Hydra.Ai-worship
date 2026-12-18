// Hydra.AI Worship: the upstream FreeShow update check is removed so volunteers are never sent to FreeShow.
// Updates are checked only when someone presses "Check for updates" on the Updates page (UpdateManager.svelte),
// which asks the Hydra GitHub releases through the main process.
export function checkForUpdates(_currentVersion: string) {
    return
}
