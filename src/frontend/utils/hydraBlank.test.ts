import { describe, expect, it } from "vitest"
import { audienceState, nextBlankState } from "./hydraBlank"

describe("Hydra volunteer blank flow", () => {
    it("blank toggles off and back on without losing live content", () => {
        let blanked = false
        expect(audienceState(blanked, true)).toBe("live")
        blanked = nextBlankState(blanked)
        expect(audienceState(blanked, true)).toBe("blank")
        blanked = nextBlankState(blanked)
        expect(audienceState(blanked, true)).toBe("live")
    })

    it("reports cleared when there is no live content", () => {
        expect(audienceState(false, false)).toBe("cleared")
    })
})
