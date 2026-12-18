<script lang="ts">
    import { get } from "svelte/store"
    import { OutputHelper } from "../helpers/OutputHelper"
    import { toggleOutputs } from "../helpers/output"
    import { activeDrawerTab, activePopup, ai, drawer, outputs } from "../../stores"
    import { hydraBlanked, hydraSimpleMode, hydraSpeechOpen, hydraSpeechSetupOpen } from "../../hydraStore"
    import { nextBlankState } from "../../utils/hydraBlank"
    import { getLiveOutput, hasLiveContent } from "../../utils/hydraOutput"
    import { SpeechToText } from "../../ai/stt/stt"

    $: currentOutput = getLiveOutput($outputs)
    $: status = $hydraBlanked ? "BLANK" : hasLiveContent(currentOutput) ? "LIVE" : "CLEARED"

    function blank() {
        toggleOutputs()
        hydraBlanked.set(nextBlankState(get(hydraBlanked)))
    }

    function openDrawer(tab: "scripture" | "shows" | "media") {
        activeDrawerTab.set(tab)
        if (get(drawer).height < 300) drawer.set({ height: get(drawer).stored || 300, stored: null })
    }

    async function openSpeech() {
        hydraSpeechSetupOpen.set(true)
        hydraSpeechOpen.set(true)
        ai.update((a) => ({ ...a, enabled: true }))
        const mic = get(ai).stt?.micDeviceId || (await SpeechToText.resolveMicDeviceId(""))
        if (mic) ai.update((a) => ({ ...a, stt: { ...(a.stt || {}), micDeviceId: mic } }))
    }
</script>

<div class="hydra-bar" class:compact={!$hydraSimpleMode}>
    <div class="status" class:blank={status === "BLANK"} class:live={status === "LIVE"}>{status}</div>
    {#if $hydraSimpleMode}
        <button on:click={() => openDrawer("scripture")}>Scripture</button>
        <button on:click={() => openDrawer("shows")}>Songs</button>
        <button on:click={() => openDrawer("media")}>Media</button>
        <button on:click={() => OutputHelper.advanceOutputs("previous")}>Previous</button>
        <button on:click={() => OutputHelper.advanceOutputs("next")}>Next</button>
    {/if}
    <button class="speech" on:click={openSpeech}>Speech</button>
    <button class="updates" data-testid="hydra-updates-button" on:click={() => activePopup.set("update_manager")}>Updates</button>
    <button class="blank" on:click={blank}>BLANK <small>F8</small></button>
    <button class="mode" on:click={() => hydraSimpleMode.set(!$hydraSimpleMode)}>
        {$hydraSimpleMode ? "Advanced mode" : "Simple mode"}
    </button>
</div>

<style>
    .hydra-bar { position: fixed; left: 12px; right: 12px; bottom: 12px; z-index: 9000; display: flex; align-items: center; gap: 8px; padding: 10px; border-radius: 12px; background: #111827ee; color: white; box-shadow: 0 8px 30px #0008; }
    button { min-height: 52px; padding: 0 18px; border: 0; border-radius: 8px; background: #263449; color: white; font-size: 18px; font-weight: 700; cursor: pointer; }
    button:hover { background: #334760; }
    .speech { background: #0b6e99; box-shadow: inset 0 0 0 2px #16b8a6; }
    .speech:hover { background: #0e84b8; }
    .blank { margin-left: auto; min-width: 160px; background: #b91c1c; }
    .blank:hover { background: #dc2626; }
    .blank small { font-size: 12px; opacity: 0.8; }
    .status { min-width: 95px; text-align: center; padding: 10px; border-radius: 8px; font-weight: 800; background: #374151; }
    .status.live { background: #047857; }
    .status.blank { background: #b91c1c; }
    .mode { font-size: 13px; font-weight: 500; opacity: 0.8; }
    .compact { left: auto; padding: 6px; }
    .compact .mode { font-size: 12px; }
</style>
