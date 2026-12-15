<script lang="ts">
    import { onMount } from "svelte"
    import type { EngineStatus } from "../../../types/ai/Ai"
    import { Main } from "../../../types/IPC/Main"
    import { requestMain } from "../../IPC/main"
    import { mediaDownloads } from "../../stores"

    let status: EngineStatus | null = null
    let checking = true
    let dismissed = typeof localStorage !== "undefined" && localStorage.getItem("hydra_speech_setup_dismissed") === "true"
    let downloadStarted = false

    $: download = $mediaDownloads.get("nemotron")
    $: downloading = downloadStarted || download?.status === "downloading"
    $: percent = download?.total ? Math.min(100, Math.floor((download.progress / download.total) * 100)) : 0

    async function check() {
        checking = true
        const result = await requestMain(Main.AI_GET_STATUS, { engineId: "nemotron" })
        status = result?.nemotron || null
        checking = false
    }

    async function install() {
        if (downloading) return
        downloadStarted = true
        await requestMain(Main.AI_SETUP, { action: "download", engineId: "nemotron" }, undefined, 60 * 60 * 1000)
        downloadStarted = false
        await check()
        if (status?.ready) localStorage.setItem("hydra_speech_setup_dismissed", "true")
    }

    function skip() {
        dismissed = true
        localStorage.setItem("hydra_speech_setup_dismissed", "true")
    }

    onMount(check)
</script>

{#if !dismissed && !checking && !status?.ready}
    <div class="speech-backdrop">
        <section class="speech-setup">
            <div class="mark">H</div>
            <h2>Install speech to scripture</h2>
            <p>Hydra.AI Worship can listen to the speaker and suggest Bible references. The speech model is a one-time download of about 682 MB.</p>
            <p class="hint">Connect to the internet for this step. After it finishes, speech runs locally on this computer.</p>
            {#if status?.unsupported}
                <p class="error">{status.error}</p>
            {:else if downloading}
                <div class="progress"><span style={`width:${percent}%`}></span></div>
                <p class="hint">Downloading speech model: {percent}%</p>
            {:else}
                <button class="install" on:click={install}>Download and install</button>
            {/if}
            <button class="skip" on:click={skip}>Skip for now</button>
        </section>
    </div>
{/if}

<style>
    .speech-backdrop { position: fixed; inset: 0; z-index: 9500; display: grid; place-items: center; padding: 20px; background: #020617cc; }
    .speech-setup { width: min(560px, 100%); padding: 30px; border-radius: 18px; background: #111827; color: white; box-shadow: 0 20px 70px #000a; text-align: center; }
    .mark { width: 64px; height: 64px; margin: 0 auto 14px; border-radius: 16px; display: grid; place-items: center; font-size: 36px; font-weight: 800; background: linear-gradient(135deg, #0b6e99, #16b8a6); }
    h2 { margin: 0 0 12px; }
    p { line-height: 1.5; opacity: 0.9; }
    .hint { font-size: 0.9em; opacity: 0.65; }
    .error { color: #fca5a5; }
    .install { width: 100%; min-height: 56px; margin-top: 12px; border: 0; border-radius: 10px; background: #0b8f7d; color: white; font-size: 18px; font-weight: 700; cursor: pointer; }
    .skip { margin-top: 14px; border: 0; background: transparent; color: #cbd5e1; cursor: pointer; }
    .progress { height: 12px; overflow: hidden; border-radius: 99px; background: #334155; }
    .progress span { display: block; height: 100%; background: #16b8a6; transition: width 0.3s; }
</style>
