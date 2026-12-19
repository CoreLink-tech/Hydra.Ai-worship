import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// Hydra: interim text (last word still being decoded) is checked often for spoken references only.
// It must never use up the words the final text needs for the full search (quotes, version names, LLM).

const hoisted = vi.hoisted(() => ({ calls: [] as Array<{ chunkWithOverlap: string; newWordsCount: number; interim?: boolean }> }))

vi.mock("svelte/store", async () => {
    const real = await vi.importActual<typeof import("svelte/store")>("svelte/store")
    return real
})
vi.mock("../../stores", async () => {
    const { writable } = await vi.importActual<typeof import("svelte/store")>("svelte/store")
    return { ai: writable({ enabled: true }), sttTranscript: writable({ finalized: "", unprocessed: "" }) }
})
vi.mock("../../utils/common", () => ({ newToast: () => {} }))
vi.mock("../manager/AiManager", () => ({
    AiManager: {
        processSTTChunk: (chunk: { chunkWithOverlap: string; newWordsCount: number; interim?: boolean }) => {
            hoisted.calls.push(chunk)
        }
    }
}))

import { get } from "svelte/store"
import { sttTranscript } from "../../stores"
import { Transcript } from "./transcript"

describe("Transcript interim handling", () => {
    beforeEach(() => {
        vi.useFakeTimers()
        hoisted.calls.length = 0
        sttTranscript.set({ finalized: "", unprocessed: "" })
        // Transcript keeps its state in statics; a timer from the previous test must not block this one
        const state = Transcript as unknown as { interimTimeout: unknown; lastSentWords: string[]; pushed: unknown[] }
        state.interimTimeout = null
        state.lastSentWords = []
        state.pushed = []
    })
    afterEach(() => {
        vi.clearAllTimers()
        vi.useRealTimers()
    })

    it("checks interim text after the throttle, flagged as interim", () => {
        Transcript.push({ text: "turn to psalm twenty three verse", interim: true })
        expect(hoisted.calls).toHaveLength(0)
        vi.advanceTimersByTime(160)
        expect(hoisted.calls).toHaveLength(1)
        expect(hoisted.calls[0].interim).toBe(true)
        expect(hoisted.calls[0].chunkWithOverlap).toBe("turn to psalm twenty three verse")
    })

    it("a steady stream of interim updates still gets checked (throttle, not debounce)", () => {
        let said = ""
        for (let i = 0; i < 10; i++) {
            said += (i ? " " : "") + `word${i}`
            Transcript.push({ text: said, interim: true })
            vi.advanceTimersByTime(60) // updates arrive faster than the 150 ms throttle
        }
        // 600 ms of continuous speech: a debounce would have fired zero times
        expect(hoisted.calls.length).toBeGreaterThanOrEqual(3)
    })

    it("interim looks do not use up the words, so the final text still gets a full search", () => {
        Transcript.push({ text: "in the beginning god created the heavens", interim: true })
        vi.advanceTimersByTime(160)
        expect(hoisted.calls).toHaveLength(1)
        expect(hoisted.calls[0].interim).toBe(true)
        expect(hoisted.calls[0].newWordsCount).toBe(7)

        // the same words now arrive as final text
        Transcript.push({ text: "in the beginning god created the heavens" })
        expect(hoisted.calls).toHaveLength(2)
        expect(hoisted.calls[1].interim).toBe(false)
        expect(hoisted.calls[1].newWordsCount).toBe(7) // not 0: nothing was consumed by the interim look
    })

    it("final text is consumed once: pushing the same words again sends nothing", () => {
        Transcript.push({ text: "the lord is my shepherd" })
        expect(hoisted.calls).toHaveLength(1)
        expect(get(sttTranscript).finalized).toBe("the lord is my shepherd")
        Transcript.push({ text: "", glue: true })
        expect(hoisted.calls).toHaveLength(1)
    })
})
