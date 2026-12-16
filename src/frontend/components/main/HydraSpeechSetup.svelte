<script lang="ts">
    import { onMount } from "svelte"
    import type { EngineStatus } from "../../../types/ai/Ai"
    import { Main } from "../../../types/IPC/Main"
    import { requestMain } from "../../IPC/main"
    import { mediaDownloads } from "../../stores"
    import { hydraSpeechSetupOpen } from "../../hydraStore"

    let status: EngineStatus | null = null
    let checking = true
    let dismissed = typeof localStorage !== "undefined" && localStorage.getItem("hydra_speech_setup_dismissed") === "true"
    let downloadStarted = false

    $: download = $mediaDownloads.get("nemotron")
    $: downloading = downloadStarted || download?.status === "downloading"
    $: percent = download?.total ? Math.min(100, Math.floor((download.progress / download.total) * 100)) : 0
    $: show = ($hydraSpeechSetupOpen || !dismissed) && !checking && !status?.ready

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
        if (status?.ready) {
            localStorage.setItem("hydra_speech_setup_dismissed", "true")
            hydraSpeechSetupOpen.set(false)
        }
    }

    function skip() {
        dismissed = true
        hydraSpeechSetupOpen.set(false)
        localStorage.setItem("hydra_speech_setup_dismissed", "true")
    }

    onMount(check)
</script>

{#if show}
    <aside class="speech-backdrop" aria-label="Speech to scripture setup">
        <section class="speech-setup">
            <button class="close" aria-label="Skip for now" on:click={skip}>×</button>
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
            <button class="skip" on:click={skip}>Skip for now and continue</button>
        </section>
    </aside>
{/if}

<style>
    .speech-backdrop { position: fixed; inset: auto 18px 108px auto; z-index: 9500; width: min(420px, calc(100vw - 36px)); background: transparent; pointer-events: none; }
    .speech-setup { position: relative; padding: 20px; border-radius: 14px; background: #111827; color: white; box-shadow: 0 16px 48px #000a; text-align: left; pointer-events: auto; border: 1px solid #334155; }
    .close { position: absolute; top: 6px; right: 10px; border: 0; background: transparent; color: #cbd5e1; font-size: 24px; cursor: pointer; }
    .mark { width: 38px; height: 38px; margin-bottom: 10px; border-radius: 10px; display: grid; place-items: center; font-size: 22px; font-weight: 800; background: linear-gradient(135deg, #0b6e99, #16b8a6); }
    h2 { margin: 0 0 8px; font-size: 1.2em; }
    p { margin: 0 0 8px; line-height: 1.45; font-size: 0.92em; opacity: 0.9; }
    .hint { font-size: 0.82em; opacity: 0.65; }
    .error { color: #fca5a5; }
    .install { width: 100%; min-height: 40px; margin-top: 6px; border: 1px solid #475569; border-radius: 8px; background: transparent; color: white; font-size: 14px; cursor: pointer; }
    .skip { width: 100%; min-height: 44px; margin-top: 10px; border: 0; border-radius: 8px; background: #0b8f7d; color: white; font-size: 15px; font-weight: 700; cursor: pointer; }
    .progress { height: 10px; overflow: hidden; border-radius: 99px; background: #334155; }
    .progress span { display: block; height: 100%; background: #16b8a6; transition: width 0.3s; }
</style>
