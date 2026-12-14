import { describe, expect, it } from "vitest"
import { PresentationController } from "./controller"
import { createPresentation } from "./model"
import { parsePresentation, serializePresentation } from "./storage"

describe("Hydra PresentationController", () => {
    it("keeps draft edits separate from the live slide", () => {
        const controller = new PresentationController(createPresentation("Sunday service"))
        const id = controller.getDraft().slides[0].id
        controller.takeLive(id)
        controller.updateSlide(id, { body: "Edited for the next service" })

        expect(controller.getLive()?.body).toBe("Add your first message")
        expect(controller.getDraft().slides[0].body).toBe("Edited for the next service")
    })

    it("navigates through the ordered slide sequence", () => {
        const controller = new PresentationController(createPresentation())
        const firstId = controller.getDraft().slides[0].id
        const secondId = controller.addSlide({ title: "Second" })
        controller.takeLive(firstId)

        expect(controller.next()?.id).toBe(secondId)
        expect(controller.previous()?.id).toBe(firstId)
    })

    it("serializes and validates a presentation", () => {
        const original = createPresentation("Youth night")
        const loaded = parsePresentation(serializePresentation(original))
        expect(loaded.name).toBe("Youth night")
        expect(loaded.slides).toHaveLength(1)
        expect(() => parsePresentation("{}"))
            .toThrow("Could not load presentation")
    })
})
