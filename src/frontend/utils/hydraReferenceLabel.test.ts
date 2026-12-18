import { describe, expect, it } from "vitest"
import { hydraReferenceLabel } from "./hydraReferenceLabel"

describe("hydraReferenceLabel", () => {
    it.each([
        [{ book: 62, chapters: [1], verses: [["9"]] }, "1 John 1:9"],
        [{ book: 43, chapters: [3], verses: [["16"]] }, "John 3:16"],
        [{ book: "45", chapters: ["8"], verses: [["1"]] }, "Romans 8:1"],
        [{ book: 19, chapters: [23], verses: [["1", "2", "3"]] }, "Psalms 23:1-3"],
        [{ book: 1, chapters: [10], verses: [["1_2"]] }, "Genesis 10:1"],
        [{ book: 1, chapters: [1], verses: [[]] }, "Genesis 1"]
    ])("labels %o as %s", (reference, expected) => {
        expect(hydraReferenceLabel(reference as any)).toBe(expected)
    })

    it("prefers the Bible's own book name", () => {
        expect(hydraReferenceLabel({ book: 19, chapters: [23], verses: [["1"]] }, "Psalm")).toBe("Psalm 23:1")
    })

    it("is empty with no verse selected", () => {
        expect(hydraReferenceLabel(undefined)).toBe("")
        expect(hydraReferenceLabel({ book: "" })).toBe("")
    })
})
