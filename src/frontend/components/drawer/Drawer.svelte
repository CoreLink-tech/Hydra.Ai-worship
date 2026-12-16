<script lang="ts">
    import { onDestroy } from "svelte"
    import { get } from "svelte/store"
    import type { DrawerTabIds } from "../../../types/Tabs"
    import { activeDrawerTab, activeEdit, activeFocus, activePage, activePopup, activeProject, activeScripture, activeShow, activeTriggerFunction, dictionary, drawer, drawerOpenedInEdit, drawerTabsData, focusMode, labelsDisabled, mediaOptions, os, outputs, previousShow, projects, quickTextCache, scriptureSettings, selected, showsCache } from "../../stores"
    import { DEFAULT_DRAWER_HEIGHT, DEFAULT_WIDTH, MENU_BAR_HEIGHT } from "../../utils/common"
    import { newToast } from "../../utils/common"
    import { startResizing, stopResizing } from "../../utils/cursor"
    import { searchMatchesReference } from "../../utils/hydraScriptureEnter"
    import { scriptureStepped } from "../../utils/hydraScriptureState"
    import { translateText } from "../../utils/language"
    import { getAccess } from "../../utils/profile"
    import { getNormalizedKey, shouldOpenReplace } from "../../utils/shortcuts"
    import { isTypingTarget } from "../../utils/shortcutsHelper"
    import { drawerTabs } from "../../values/tabs"
    import Content from "../drawer/Content.svelte"
    import Navigation from "../drawer/Navigation.svelte"
    import { keysToID } from "../helpers/array"
    import { history } from "../helpers/history"
    import { setDrawerTabData } from "../helpers/historyHelpers"
    import Icon from "../helpers/Icon.svelte"
    import { selectTextOnFocus } from "../helpers/inputActions"
    import { setOutput } from "../helpers/output"
    import { loadShows } from "../helpers/setShow"
    import { getLayoutRef } from "../helpers/show"
    import { updateOut } from "../helpers/showActions"
    import T from "../helpers/T.svelte"
    import Button from "../inputs/Button.svelte"
    import MaterialButton from "../inputs/MaterialButton.svelte"
    import Resizeable from "../system/Resizeable.svelte"
    import Info from "./info/Info.svelte"
    import { playScripture } from "./bible/scripture"

    const minHeight = 40
    const topHeight = 40
    let maxHeight = window.innerHeight - topHeight - ($os.platform === "win32" ? MENU_BAR_HEIGHT - 0.3 : 0)
    $: height = $drawer.height

    let move = false
    let mouse: null | { x: number; y: number; offsetY: number } = null
    function mousedown(e: any) {
        if (e.target.closest(".search")) return
        startResizing("ns-resize")
        maxHeight = window.innerHeight - topHeight - ($os.platform === "win32" ? MENU_BAR_HEIGHT - 0.3 : 0)
        mouse = { x: e.clientX, y: e.clientY, offsetY: window.innerHeight - height - e.clientY }
    }

    $: if ($activePage === "show" && $drawer.autoclosed) setTimeout(() => drawer.set({ height: $drawer.stored ?? DEFAULT_DRAWER_HEIGHT, stored: null }), 100)

    let animFrame: number | null = null
    function mousemove(e: any) {
        if (!mouse) return
        if ($selected?.id || $selected?.data?.length) selected.set({ id: null, data: [] })
        if (animFrame) return
        animFrame = requestAnimationFrame(() => {
            animFrame = null
            if (!mouse) return
            const newHeight = getHeight(window.innerHeight - e.clientY - mouse.offsetY)
            if (newHeight !== $drawer.height) {
                drawer.set({ height: newHeight, stored: null })
                const isClosed = newHeight <= minHeight
                if (isClosed) drawerOpenedInEdit.set(false)
                else if ($activePage === "edit") drawerOpenedInEdit.set(true)
            }
        })
    }

    function getHeight(height: number) {
        if (height < minHeight * 2) return minHeight
        if (height > maxHeight) return maxHeight
        move = true
        return height
    }

    $: storeHeight = $drawer.stored
    function click(e: any) {
        if ((height > minHeight && e?.target?.closest("button")) || move || e?.target instanceof HTMLInputElement) { move = false; return }
        if (height > minHeight) {
            if (e === null || e?.target.classList.contains("top") || e?.target?.closest("#" + $activeDrawerTab)) closeDrawer()
            drawerOpenedInEdit.set(false)
            return
        }
        drawer.set({ height: storeHeight === null || storeHeight < DEFAULT_DRAWER_HEIGHT ? DEFAULT_DRAWER_HEIGHT : storeHeight, stored: null })
        if ($activePage === "edit") drawerOpenedInEdit.set(true)
        if (e === null && ["shows", "overlays", "templates", "media", "audio"].includes($activeDrawerTab)) {
            if ($activeDrawerTab === "media") mediaOptions.update((a) => ({ ...a, view: "all" }))
            setDrawerTabData($activeDrawerTab, "all")
        }
    }

    function closeDrawer() { drawer.set({ height: minHeight, stored: height }); drawerOpenedInEdit.set(false) }
    function mouseup(e: any) {
        if (!e.target.closest("input") && !e.target.closest(".contextMenu") && !searchValue.length) searchActive = false
        if (animFrame) { cancelAnimationFrame(animFrame); animFrame = null }
        if (mouse) { stopResizing(); mouse = null }
        if (!e.target.closest(".top")) move = false
    }

    onDestroy(() => { if (animFrame) cancelAnimationFrame(animFrame); if (mouse) stopResizing() })

    $: activeTab = $activeDrawerTab
    function openDrawerTab(tab: { id: string; name: string; icon: string }) {
        const newId = tab.id as DrawerTabIds
        if ($activeDrawerTab === newId) return
        activeTab = newId
        setTimeout(() => { activeDrawerTab.set(newId); setTimeout(() => (document.activeElement as any)?.blur(), 10) }, 10)
    }

    let searchValue = ""
    $: if ($activeDrawerTab) searchValue = ""
    const removeWhitespace = (v: string) => v.trim().replace(/\s+/g, " ")
    $: searchValue = removeWhitespace(searchValue) + (searchValue.endsWith(" ") ? " " : "")

    // Enter validates directly against the resolved reference. It must not depend on a
    // local flag that every keystroke resets.
    function search() {
        scriptureStepped.set(false)
        if (storeHeight === null && $drawer.height > minHeight) return
        click(null)
    }

    let firstMatch: null | any = null
    let searchElem: HTMLInputElement | undefined
    async function keydown(e: KeyboardEvent) {
        if (e.shiftKey || e.altKey) return
        const ctrlKey = e.ctrlKey || e.metaKey ? getNormalizedKey(e) : ""
        if (ctrlKey === "f") {
            if ($activePopup === "show" || shouldOpenReplace()) return
            focusSearch()
            const isClosed = $drawer.height <= minHeight
            const mediaTab = ["media", "audio"].includes($activeDrawerTab)
            if (isClosed && mediaTab) { activeDrawerTab.set("shows"); setDrawerTabData("shows", "all") }
        } else if (ctrlKey === "d" && !isTypingTarget(document.activeElement)) {
            if (!$selected?.id && !$activeEdit.items.length) click(null)
        } else if (e.key === "Enter") {
            if (document.activeElement !== searchElem || !searchValue.trim().length || !firstMatch) return
            if ($activeDrawerTab !== "shows") return
            let match = $activeShow?.data?.searchInput === true ? { id: $activeShow.id } : firstMatch
            if (match === "SEARCH_CREATE") {
                const name = searchValue.trim()
                quickTextCache.set({ name: name[0]?.toUpperCase() + name.slice(1), text: "", fromSearch: true })
                activePopup.set("show")
                return
            }
            if (!$activeProject) {
                if ($focusMode) activeFocus.set({ id: match.id, type: "show" })
                else activeShow.set({ id: match.id, type: "show" })
                return
            }
            if (e.ctrlKey || e.metaKey) {
                const showId = match.id
                await loadShows([showId])
                if (!$showsCache[showId]) return
                let layoutRef = getLayoutRef(showId)
                let firstEnabledIndex = layoutRef.findIndex((a) => !a.data.disabled)
                if (firstEnabledIndex === -1) return
                updateOut("active", firstEnabledIndex, layoutRef)
                setOutput("slide", { id: showId, layout: $showsCache[showId].settings.activeLayout, index: firstEnabledIndex })
                return
            }
            searchElem.select()
            const currentIndex = $focusMode ? $activeFocus?.index : $activeShow?.index
            let newIndex = (currentIndex ?? $projects[$activeProject]?.shows?.length - 1) + 1
            if ($activePage === "show") history({ id: "UPDATE", newData: { key: "shows", index: newIndex, data: { id: match.id } }, oldData: { id: $activeProject }, location: { page: "show", id: "project_ref" } })
            if ($focusMode) activeFocus.set({ ...match, index: newIndex, type: "show" })
            else activeShow.set({ ...match, index: newIndex })
            searchValue = ""
        }
    }

    function searchKeydown(e: KeyboardEvent) {
        if (e.key === "Escape") { searchActive = false; searchValue = ""; return }
        if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && $activeDrawerTab === "scripture") {
            e.preventDefault()
            e.stopPropagation()
            console.info("Hydra Enter: fired", { searchValue, reference: $activeScripture?.reference })
            if (!searchMatchesReference(searchValue, $activeScripture?.reference as any, true, $scriptureStepped)) {
                console.warn("Hydra Enter: search does not match the active reference", { searchValue, reference: $activeScripture?.reference })
                newToast({ message: "That reference is not ready yet. Check the verse in the preview and press Enter again." })
                return
            }
            playScripture().then(() => {
                const isLive = Object.values(get(outputs)).some((output: any) => output?.out?.slide?.id)
                console.info("Hydra Enter: outputs after playScripture", { isLive })
                if (!isLive) newToast({ message: "Verse not sent. Connect the projector in Extend mode and try again." })
                ;(document.activeElement as any)?.blur()
            })
        }
    }

    $: if ($activeShow?.type === undefined || $activeShow?.type === "show") previousShow.set(JSON.stringify($activeShow))
    $: tabs = keysToID(drawerTabs)
    let searchActive = false
    $: if (searchActive) setTimeout(() => searchElem?.focus(), 10)
    $: if ($activeTriggerFunction === "drawer_search") focusSearch()
    function focusSearch() { searchActive = false; setTimeout(() => (searchActive = true)) }
    const hiddenInFocusMode = ["templates", "calendar"]
</script>

<svelte:window on:mouseup={mouseup} on:mousemove={mousemove} on:keydown={keydown} />

<section class="drawer" style="height: {height}px">
    <div class="top context #drawer_top" on:mousedown={mousedown} on:click={click}>
        <span class="tabs">
            {#each tabs as tab, i}
                {#if $drawerTabsData[tab.id]?.enabled !== false && getAccess(tab.id).global !== "none" && (!$focusMode || !hiddenInFocusMode.includes(tab.id))}
                    <MaterialButton id={tab.id} style="border-radius: 0;border-bottom: 2px solid var(--primary);padding: 0.2em 0.8em;" class="context #drawer_top" title="<b>{tab.name.split('.')[0]}.{tab.name.split('.')[1]}</b>{tab.title ? `\n${tab.title}` : ''} [Ctrl+{i + 1}]" isActive={activeTab === tab.id} on:click={() => openDrawerTab(tab)} on:dblclick={closeDrawer}>
                        <Icon id={tab.icon} size={1.3} white={activeTab === tab.id} />
                        {#if !$labelsDisabled && !$focusMode}<span><T id={tab.name} /></span>{/if}
                    </MaterialButton>
                {/if}
            {/each}
        </span>

        <input bind:this={searchElem} class:hidden={!searchActive && !searchValue.length} class="search edit drawer_search" type="text" placeholder={translateText("main.search...", $dictionary)} bind:value={searchValue} on:input={search} on:keydown={searchKeydown} use:selectTextOnFocus />
        {#if !searchActive && !searchValue.length}
            <Button class="search" style="border-bottom: 2px solid var(--secondary);" on:click={() => (searchActive = true)} title={translateText("tabs.search_tip [Ctrl+F]")} bold={false}>
                <Icon id="search" size={1.4} white right={!$labelsDisabled && !$focusMode} />
                {#if !$labelsDisabled && !$focusMode}<p style="opacity: 0.8;font-size: 1.1em;"><T id="main.search" /></p>{/if}
            </Button>
        {:else}
            {#if $activeDrawerTab === "scripture"}
                <div class="clearSearch autocomplete"><Icon id="autofill" white /></div>
                <div class="clearSearch options" on:mousedown|stopPropagation on:mouseup|stopPropagation>
                    <Button style="height: 100%;" title={translateText("edit.options")} on:click={() => activePopup.set("drawer_search_options")}>
                        <Icon id="options" white={!$scriptureSettings.enterSwapped} />
                    </Button>
                </div>
            {/if}
            <div class="clearSearch">
                <Button style="height: 100%;" title={translateText("clear.search")} on:click={() => { searchValue = ""; searchElem?.focus() }}>
                    <Icon id="clear" white />
                </Button>
            </div>
        {/if}
    </div>

    <div class="content">
        <Resizeable id="leftPanelDrawer"><Navigation id={$activeDrawerTab} /></Resizeable>
        <Content id={$activeDrawerTab} bind:searchValue bind:firstMatch />
        <Resizeable id="rightPanelDrawer" let:width side="right"><div class="right" class:row={width > DEFAULT_WIDTH * 1.8}><Info id={$activeDrawerTab} /></div></Resizeable>
    </div>
</section>

<style>
    section { display: flex; flex-direction: column; width: 100%; height: 100px; z-index: 20; background-color: var(--primary); }
    .top { position: relative; height: 40px; display: flex; justify-content: space-between; padding-top: 4px; box-shadow: 0 -1.8px 8px rgb(0 0 0 / 0.2); z-index: 1; }
    .top::after { content: ""; background-color: var(--primary-lighter); position: absolute; top: 0; width: 100%; height: 4px; cursor: ns-resize; }
    .top .tabs { display: flex; overflow-x: auto; overflow-y: hidden; }
    .search { background-color: rgb(0 0 0 / 0.2); color: var(--text); font-size: inherit; font-family: inherit; width: var(--navigation-width); min-width: var(--navigation-width); padding: 0 8px; padding-right: 40px; border: none; border-radius: 4px; border-inline-start: 4px solid var(--primary-darker); }
    .search:active, .search:focus { outline: 2px solid var(--secondary); outline-offset: -2px; }
    .search::placeholder { color: inherit; opacity: 0.4; }
    .clearSearch { position: absolute; right: 0; height: calc(100% - 4px); z-index: 1; }
    .clearSearch.options { right: 40px; }
    .clearSearch.autocomplete { right: 90px; display: flex; align-items: center; opacity: 0.2; pointer-events: none; }
    .hidden { display: none; }
    .content { display: flex; height: calc(100% - 40px); justify-content: space-between; }
    .right { display: contents; }
    .right.row :global(.scroll.split) { flex-direction: row-reverse; }
    .right.row :global(.scroll.split .border) { border-inline-end: 2px solid var(--primary-lighter); overflow-y: auto; }
    .right.row :global(.scroll.split .zoomed) { flex: 1; }
    @media screen and (max-width: 750px) { .tabs span { display: none; } }
</style>
