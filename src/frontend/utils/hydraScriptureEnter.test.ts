import { describe, expect, it } from "vitest"
import { searchMatchesReference } from "./hydraScriptureEnter"

const ref = (chapter: number, verse: number) => ({ chapters: [chapter], verses: [[verse]] })

describe("Enter only displays the verse that was typed", () => {
    it("accepts matching references", () => {
        expect(searchMatchesReference("Genesis 10:1", ref(10, 1), true)).toBe(true)
        expect(searchMatchesReference("John 3 16", ref(3, 16), true)).toBe(true)
        expect(searchMatchesReference("Romans 8:1", ref(8, 1), true)).toBe(true)
        expect(searchMatchesReference("1 John 1:9", ref(1, 9), true)).toBe(true)
        expect(searchMatchesReference("John 3:16-18", ref(3, 16), true)).toBe(true)
    })

    it("blocks a stale Genesis 1:1 when something else was typed", () => {
        expect(searchMatchesReference("Genesis 10:1", ref(1, 1), true)).toBe(false)
        expect(searchMatchesReference("John 3:16", ref(1, 1), true)).toBe(false)
    })

    it("blocks unresolved or incomplete searches", () => {
        expect(searchMatchesReference("Genesis 10:1", ref(10, 1), false)).toBe(false)
        expect(searchMatchesReference("Psalm 119", ref(119, 1), true)).toBe(false)
        expect(searchMatchesReference("Gen", ref(1, 1), true)).toBe(false)
        expect(searchMatchesReference("John 3:16", null, true)).toBe(false)
    })

    it("allows the verse reached with the arrow keys", () => {
        expect(searchMatchesReference("Genesis 10:1", ref(10, 2), true, true)).toBe(true)
        expect(searchMatchesReference("Genesis 10:1", ref(10, 2), false, true)).toBe(false)
    })
})
