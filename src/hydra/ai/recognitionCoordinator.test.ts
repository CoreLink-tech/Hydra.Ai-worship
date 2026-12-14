import { describe, expect, it, vi } from "vitest"
import { HydraRecognitionCoordinator } from "./recognitionCoordinator"

describe("HydraRecognitionCoordinator", () => {
    it("keeps the operator in control with ask policy", async () => {
        const present = vi.fn()
        const coordinator = new HydraRecognitionCoordinator({
            detectScripture: async () => ({ reference: "John 1:1", confidence: 98 }),
            presentScripture: present
        })
        coordinator.setEnabled(true)
        coordinator.start()

        const result = await coordinator.handleFinalTranscript("open John 1:1")
        expect(result?.action).toBe("pending-approval")
        expect(present).not.toHaveBeenCalled()
        expect(coordinator.approvePending()).toBe(true)
        expect(present).toHaveBeenCalledWith({ reference: "John 1:1", confidence: 98 })
    })

    it("auto-presents only above the configured threshold", async () => {
        const present = vi.fn()
        const coordinator = new HydraRecognitionCoordinator(
            { detectScripture: async () => ({ reference: "Romans 8:28", confidence: 80 }), presentScripture: present },
            "high"
        )
        coordinator.setEnabled(true)
        coordinator.start()

        const result = await coordinator.handleFinalTranscript("Romans eight twenty-eight")
        expect(result?.action).toBe("presented")
        expect(present).toHaveBeenCalledOnce()
    })

    it("rejects low-confidence candidates without changing the live output", async () => {
        const present = vi.fn()
        const coordinator = new HydraRecognitionCoordinator({ detectScripture: async () => ({ reference: "John 1:1", confidence: 50 }), presentScripture: present })
        coordinator.setEnabled(true)
        coordinator.start()

        expect(await coordinator.handleFinalTranscript("maybe John one")).toBeNull()
        expect(present).not.toHaveBeenCalled()
    })
})
