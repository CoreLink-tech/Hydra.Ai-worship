<script lang="ts">
    import { onDestroy, onMount } from "svelte"
    import { Main } from "../../../../types/IPC/Main"
    import type { HydraUpdateStatus } from "../../../../types/IPC/Main"
    import { destroyMain, receiveMain, requestMain, sendMain } from "../../../IPC/main"
    import { version } from "../../../stores"

    // Hydra.AI Worship updates: checks only the Hydra releases on GitHub, never upstream FreeShow.
    let status: HydraUpdateStatus = { state: "idle", currentVersion: $version }
    let busy = false

    const listener = receiveMain(Main.HYDRA_UPDATE_STATUS, (data) => {
        if (data) status = data
    })
    onDestroy(() => destroyMain(listener))

    onMount(async () => {
        const current = await requestMain(Main.HYDRA_UPDATE_STATUS)
        if (current) status = current
    })

    async function run(action: "check" | "download" | "install") {
        if (busy) return
        busy = true
        const result = await requestMain(Main.HYDRA_UPDATE, { action }, undefined, action === "download" ? 60 * 60 * 1000 : 60000)
        if (result) status = result
        busy = false
    }

    const megabytes = (bytes = 0) => (bytes / 1024 / 1024).toFixed(0)

    $: current = status.currentVersion || $version
    $: notes = (status.notes || "").replace(/<[^>]*>/g, "").trim()
</script>

<div class="hydra-updates" data-testid="hydra-updates">
    <div class="row">
        <span class="label">This computer has</span>
        <span class="value" data-testid="update-current">v{current}</span>
    </div>

    {#if status.state === "idle"}
        <p>Press the button to check for a newer Hydra.AI Worship. You need the internet for this. Your songs, Bibles and settings stay the same.</p>
    {:else if status.state === "checking"}
        <p class="info" data-testid="update-message">Checking for updates...</p>
    {:else if status.state === "uptodate"}
        <p class="ok" data-testid="update-message">You have the latest version.</p>
    {:else if status.state === "available"}
        <p class="new" data-testid="update-message">Update available: v{status.latestVersion}</p>
    {:else if status.state === "downloading"}
        <p class="info" data-testid="update-message">
            Downloading v{status.latestVersion}... {status.percent || 0}%{#if status.total}&nbsp;({megabytes(status.transferred)} of {megabytes(status.total)} MB){/if}
        </p>
        <div class="bar"><div style="width: {status.percent || 0}%;" /></div>
    {:else if status.state === "downloaded"}
        <p class="new" data-testid="update-message">v{status.latestVersion} is ready to install.</p>
        <p>Hydra will save your work, close, install the update and open again by itself. Don't do this during a service.</p>
    {:else if status.state === "installing"}
        <p class="info" data-testid="update-message">Saving and closing to install the update...</p>
    {:else if status.state === "error"}
        <p class="error" data-testid="update-message">{status.error || "Could not check for updates."}</p>
    {/if}

    {#if notes && (status.state === "available" || status.state === "downloaded")}
        <div class="notes">{notes}</div>
    {/if}

    <div class="buttons">
        {#if status.state === "available"}
            <button class="primary" data-testid="update-download" disabled={busy} on:click={() => run("download")}>Download update</button>
        {:else if status.state === "downloaded"}
            <button class="primary" data-testid="update-install" disabled={busy} on:click={() => run("install")}>Install and restart</button>
        {:else if status.state !== "downloading" && status.state !== "installing"}
            <button class="primary" data-testid="update-check" disabled={busy || status.state === "checking"} on:click={() => run("check")}>Check for updates</button>
        {/if}
        <button class="link" on:click={() => sendMain(Main.URL, "https://github.com/CoreLink-tech/Hydra.Ai-worship/releases")}>Open the download page</button>
    </div>
</div>

<style>
    .hydra-updates {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-width: 420px;
        max-width: 620px;
        font-size: 1.05em;
    }
    .row {
        display: flex;
        justify-content: space-between;
        gap: 10px;
    }
    .label {
        opacity: 0.8;
    }
    .value {
        font-weight: 700;
    }
    p {
        margin: 0;
        line-height: 1.4;
        white-space: normal;
        overflow: visible;
        text-overflow: clip;
        overflow-wrap: anywhere;
    }
    .ok {
        color: #34d399;
        font-weight: 700;
    }
    .new {
        color: #38bdf8;
        font-weight: 700;
        font-size: 1.15em;
    }
    .info {
        font-weight: 600;
    }
    .error {
        color: #f87171;
        font-weight: 700;
    }
    .bar {
        height: 12px;
        border-radius: 6px;
        background: var(--primary-darker);
        overflow: hidden;
    }
    .bar div {
        height: 100%;
        background: #0b6e99;
        transition: width 0.3s;
    }
    .notes {
        white-space: pre-wrap;
        max-height: 200px;
        overflow-y: auto;
        padding: 12px;
        border-radius: 8px;
        background: var(--primary-darker);
        font-size: 0.9em;
    }
    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 6px;
    }
    button {
        min-height: 46px;
        padding: 0 18px;
        border: 0;
        border-radius: 8px;
        font-size: 1em;
        font-weight: 700;
        cursor: pointer;
        color: white;
    }
    button:disabled {
        opacity: 0.5;
        cursor: default;
    }
    .primary {
        background: #0b6e99;
        flex: 1;
    }
    .primary:hover:not(:disabled) {
        background: #0e84b8;
    }
    .link {
        background: #263449;
    }
    .link:hover {
        background: #334760;
    }
</style>
