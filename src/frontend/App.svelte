<script lang="ts">
    import MainLayout from "./MainLayout.svelte"
    import MainOutput from "./MainOutput.svelte"
    import HydraSpeechSetup from "./components/main/HydraSpeechSetup.svelte"
    import HydraVolunteerBar from "./components/main/HydraVolunteerBar.svelte"
    import MediaSource from "./components/output/layers/MediaSource.svelte"
    import ContextMenu from "./components/context/ContextMenu.svelte"
    import Pdf from "./components/export/Pdf.svelte"
    import Guide from "./components/guide/Guide.svelte"
    import { getContrast } from "./components/helpers/color"
    import { getBlending } from "./components/helpers/output"
    import { checkTimers, startEventTimer, startTimer } from "./components/helpers/timerTick"
    import Loader from "./components/main/Loader.svelte"
    import ProgressPanel from "./components/main/ProgressPanel.svelte"
    import MenuBar from "./components/main/MenuBar.svelte"
    import Popup from "./components/main/Popup.svelte"
    import ProfileSelector from "./components/main/ProfileSelector.svelte"
    import Recorder from "./components/main/Recorder.svelte"
    import StatusIndicator from "./components/main/StatusIndicator.svelte"
    import Toast from "./components/main/Toast.svelte"
    import TooltipManager from "./components/main/TooltipManager.svelte"
    import QuickSearch from "./components/quicksearch/QuickSearch.svelte"
    import Center from "./components/system/Center.svelte"
    import { hydraSimpleMode } from "./hydraStore"
    import { activeProfile, activeTimers, closeAd, currentWindow, disabledServers, events, language, loaded, localeDirection, os, outputDisplay, outputs, profiles, theme, themes, timers } from "./stores"
    import { focusArea, logerror, mainClick, toggleRemoteStream } from "./utils/common"
    import { ensureLocalKjv } from "./utils/hydraBibles"
    import { hydraKeydown } from "./utils/hydraShortcuts"
    import { keydown } from "./utils/shortcuts"
    import { startup } from "./utils/startup"

    startup()

    $: isWindows = !$currentWindow && $os.platform === "win32"
    $: if ($activeTimers.length) startTimer()
    $: if (Object.keys($timers).length) checkTimers()
    $: if (Object.keys($events).length) startEventTimer()
    $: if (($loaded && $disabledServers.output_stream !== "") || !$outputDisplay) setTimeout(toggleRemoteStream, 1000)
    $: if ($closeAd) setTimeout(() => closeAd.set(false), 10)

    // Hydra: register the bundled offline King James once the app has loaded its settings.
    $: if ($loaded && !$currentWindow) setTimeout(ensureLocalKjv, 800)

    // Hydra: the volunteer bar is fixed to the bottom, so keep that strip free of app controls.
    $: reserveBar = $loaded && !$currentWindow

    let blending = ""
    $: if ($currentWindow === "output" && Object.values($outputs)[0]?.blending) blending = getBlending()
    $: document.documentElement.setAttribute("dir", $localeDirection)
    $: document.documentElement.setAttribute("lang", $language)
    $: contrastColor = getContrast($themes[$theme]?.colors?.secondary || "")
    $: secondaryContrast = `--secondary-text: ${contrastColor === "#000000" ? "#131313" : "#f0f0ff"};`
    $: globalStyle = `${isWindows ? "height: calc(100% - 25px);" : ""}${secondaryContrast}${blending}${reserveBar ? "padding-bottom: 84px;box-sizing: border-box;" : ""}`

    let ready = false
    $: if ($loaded) hasLoaded()
    function hasLoaded() {
        setTimeout(() => (ready = true), 51)
    }

    function handleKeydown(event: KeyboardEvent) {
        if (!hydraKeydown(event)) keydown(event)
    }
</script>

<svelte:window on:keydown={handleKeydown} on:mousedown={focusArea} on:click={mainClick} on:error={logerror} on:unhandledrejection={logerror} />

{#if $currentWindow === "pdf"}
    <Pdf />
{:else}
    {#if isWindows && !$hydraSimpleMode}
        <MenuBar />
    {/if}

    <main style={globalStyle} class:closeAd={$closeAd} class:background={$currentWindow === "output" || $currentWindow === "media"}>
        <ContextMenu />
        <TooltipManager />

        {#if $currentWindow === "output"}
            <MainOutput />
        {:else if $currentWindow === "media"}
            <MediaSource />
        {:else if $loaded}
            <Popup />
            <QuickSearch />
            <Toast />
            <StatusIndicator />
            <Recorder />
            <Guide />
            <ProgressPanel />
            <MainLayout />
            <HydraVolunteerBar />
            <HydraSpeechSetup />
            {#if ready && Object.keys($profiles).filter((a) => a !== "admin").length && $activeProfile === null}
                <ProfileSelector />
            {/if}
        {:else}
            <Center><Loader size={2} /></Center>
        {/if}
    </main>
{/if}

<style>
    main { height: 100%; }
    main:not(.background) { background-color: var(--primary); }
    .closeAd { height: 1px; }
</style>
