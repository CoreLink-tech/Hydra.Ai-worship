import { get } from "svelte/store"
import { toggleOutputs } from "../components/helpers/output"
import { hydraBlanked } from "../hydraStore"
import { activeDrawerTab, activeScripture, openScripture } from "../stores"
import { nextBlankState } from "./hydraBlank"
import { scriptureStepped } from "./hydraScriptureState"

export function hydraKeydown(event: KeyboardEvent): boolean {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const target = document.activeElement as HTMLElement | null
        if (!target?.classList.contains("drawer_search")) return false
        if (get(activeDrawerTab) !== "scripture") return false

        const reference = get(activeScripture)?.reference
        if (!reference?.book || !reference.chapters?.length) return false

        const currentVerse = Number(String(reference.verses?.[0]?.[0] ?? 1).split("_")[0]) || 1
        const step = event.key === "ArrowDown" ? 1 : -1
        event.preventDefault()
        scriptureStepped.set(true)
        openScripture.set({ book: Number(reference.book), chapter: reference.chapters[reference.chapters.length - 1], verses: [[Math.max(1, currentVerse + step)]], play: false })
        return true
    }

    if (event.key !== "F8") return false
    event.preventDefault()
    if (event.repeat) return true

    toggleOutputs()
    hydraBlanked.set(nextBlankState(get(hydraBlanked)))
    return true
}
