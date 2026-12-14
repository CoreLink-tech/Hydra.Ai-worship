import { describe, expect, it, vi } from "vitest"
import { HydraCommandEngine } from "./commandEngine"
import { parseVoiceCommand } from "./voiceCommands"
import { PresentationController } from "../presentation/controller"

describe("Hydra offline voice commands", () => {
    it.each([
        ["Open John 1:1", { book: "John", chapter: 1, verse: 1 }],
        ["Romans eight twenty-eight", { book: "Romans", chapter: 8, verse: 28 }],
        ["First John chapter three verse sixteen", { book: "1 John", chapter: 3, verse: 16 }],
        ["Display Psalm 23", { book: "Psalms", chapter: 23 }]
    ])("parses %s without a network request", (input, reference) => {
        expect(parseVoiceCommand(input)).toEqual({ type: "open-scripture", reference })
    })

    it("routes navigation to the shared presentation controller", () => {
        const controller = new PresentationController()
        const second = controller.addSlide({ title: "Second" })
        controller.takeLive(controller.getDraft().slides[0].id)
        const engine = new HydraCommandEngine(controller, { openScripture: vi.fn() })

        engine.handleTranscript("next slide")
        expect(controller.getLive()?.id).toBe(second)
    })
})
