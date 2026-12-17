import { describe, expect, it } from "vitest"
import { normalizeReferences } from "./references"

const cache = {
    referenceIndex: new Map([
        ["genesis 10", { verseCount: 32 }],
        ["john 3", { verseCount: 36 }],
        ["psalm 119", { verseCount: 176 }],
        ["1 john 1", { verseCount: 10 }],
        ["romans 8", { verseCount: 39 }]
    ])
} as any

describe("Hydra scripture reference entry", () => {
    it.each([
        ["Genesis 10 verse 1", "Genesis 10:1"],
        ["Romans 8 verse 1", "Romans 8:1"],
        ["John 3 verse 16", "John 3:16"],
        ["Psalm 119", "Psalm 119"],
        ["1 John 1:9", "1 John 1:9"],
        ["John chapter 3 and verse 16", "John 3:16"]
    ])("normalizes %s", (input, expected) => {
        expect(normalizeReferences(input, cache)).toBe(expected)
    })
})
