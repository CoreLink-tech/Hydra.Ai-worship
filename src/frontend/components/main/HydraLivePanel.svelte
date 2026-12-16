<script lang="ts">
    import { get } from "svelte/store"
    import { activeScripture, outputs } from "../../stores"
    import { hydraBlanked } from "../../hydraStore"

    $: currentOutput = Object.values($outputs)[0]
    $: hasContent = !!(currentOutput?.out?.slide?.id || currentOutput?.out?.background?.path || currentOutput?.out?.background?.id || currentOutput?.out?.overlays?.length)
    $: status = $hydraBlanked ? "BLANK" : hasContent ? "LIVE" : "READY"
    $: reference = $activeScripture?.reference
    $: bookName = reference?.book ? `Book ${reference.book}` : ""
    $: chapter = reference?.chapters?.[0] || ""
    $: verse = String(reference?.verses?.[0]?.[0] || "").split("_")[0]
    $: label = reference?.book ? `${bookName} ${chapter}${verse ? ":" + verse : ""}`.trim() : "No verse selected"
</script>

<div class="live-panel" class:live={status === "LIVE"} class:blank={status === "BLANK"}>
    <div class="head">
        <span class="title">LIVE</span>
        <span class="badge">{status}</span>
    </div>
    <div class="screen">
        <span class="reference">{label}</span>
        <span class="hint">{status === "LIVE" ? "On the projector now" : "Press Enter to send the selected verse"}</span>
    </div>
</div>

<style>
    .live-panel { margin: 6px; border: 2px solid var(--primary-lighter); border-radius: 10px; background: var(--primary-darkest); overflow: hidden; }
    .live-panel.live { border-color: #047857; }
    .live-panel.blank { border-color: #b91c1c; }
    .head { display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; background: var(--primary-darker); }
    .title { font-size: 0.8em; font-weight: 800; letter-spacing: 0.08em; opacity: 0.7; }
    .badge { font-size: 0.75em; font-weight: 800; padding: 3px 8px; border-radius: 5px; background: #374151; }
    .live .badge { background: #047857; }
    .blank .badge { background: #b91c1c; }
    .screen { display: flex; flex-direction: column; gap: 4px; padding: 14px 10px; min-height: 70px; justify-content: center; background: #0b0d12; }
    .reference { color: #f0f0ff; font-weight: 700; font-size: 1em; }
    .hint { color: #f0f0ff; opacity: 0.55; font-size: 0.8em; }
</style>
