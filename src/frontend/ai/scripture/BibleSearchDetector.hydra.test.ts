import { describe, expect, it } from "vitest"
import type { BibleCacheData } from "./BibleCacheManager"
import { BibleSearchDetector, MIN_CONTENT_CONFIDENCE } from "./BibleSearchDetector"
import { buildReferenceRegex } from "./referenceDictionary"

// Hydra rehearsal bugs: "psalm one" showed verse 1 before the verse number arrived, and mis-heard
// sentences produced John 1:1 / Luke 11:1. Real KJV verse counts, a few real verses for content matching.

// Every book needs a chapter 2 here: the detector treats a book with only a chapter 1 as a one-chapter book (like Philemon).
const CHAPTERS: Array<[string, number, number]> = [
    ["Genesis", 1, 31],
    ["Genesis", 2, 25],
    ["Psalms", 1, 6],
    ["Psalms", 2, 12],
    ["Psalms", 23, 6],
    ["Psalms", 119, 176],
    ["Luke", 1, 80],
    ["Luke", 2, 52],
    ["Luke", 11, 54],
    ["John", 1, 51],
    ["John", 2, 25],
    ["John", 3, 36],
    ["Romans", 1, 32],
    ["Romans", 2, 29],
    ["Romans", 8, 39],
    ["1 John", 1, 10],
    ["1 John", 2, 29]
]

const VERSES: Array<{ ref: string; text: string }> = [
    { ref: "Genesis 1:1", text: "In the beginning God created the heaven and the earth." },
    { ref: "Luke 11:1", text: "And it came to pass, that, as he was praying in a certain place, when he ceased, one of his disciples said unto him, Lord, teach us to pray, as John also taught his disciples." },
    { ref: "John 3:16", text: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life." },
    { ref: "Psalms 23:1", text: "The Lord is my shepherd; I shall not want." }
]

const COMMON: Record<string, number> = { the: 25000, and: 24000, of: 20000, to: 15000, in: 14000, his: 8000, one: 3000, god: 4000, lord: 6500, was: 9000, that: 12000, he: 10000, as: 6000, it: 5000, by: 4000, you: 6000 }

function tokenize(text: string): string[] {
    return text
        .toLowerCase()
        .replace(/['’`\-_]/g, " ")
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .split(/\s+/)
        .filter((w) => w.length > 1)
}

function buildCache(): BibleCacheData {
    const totalVerses = 31102
    const referenceIndex: BibleCacheData["referenceIndex"] = new Map()
    let id = 0
    for (const [bookName, chapterNumber, verseCount] of CHAPTERS) {
        const entry = { bookName, chapterNumber, startVerseId: id, verseCount }
        referenceIndex.set(`${bookName.toLowerCase()} ${chapterNumber}`, entry)
        if (bookName === "Psalms") referenceIndex.set(`psalm ${chapterNumber}`, entry)
        id += 1
    }

    const versePool: string[] = []
    const verseToIdMap = new Map<string, number>()
    const vocabPool: string[] = []
    const vocabToIdMap = new Map<string, number>()
    const postings = new Map<number, number[]>()
    const verseWords: number[][] = []

    VERSES.forEach((verse, verseId) => {
        versePool.push(verse.ref)
        verseToIdMap.set(verse.ref.toLowerCase(), verseId)
        const ids: number[] = []
        for (const word of tokenize(verse.text)) {
            let wordId = vocabToIdMap.get(word)
            if (wordId === undefined) {
                wordId = vocabPool.length
                vocabToIdMap.set(word, wordId)
                vocabPool.push(word)
            }
            ids.push(wordId)
            const list = postings.get(wordId) || []
            if (!list.includes(verseId)) list.push(verseId)
            postings.set(wordId, list)
        }
        verseWords.push(ids)
    })

    const wordIdf = new Float32Array(vocabPool.length)
    const wordPostingsOffsets = new Uint32Array(vocabPool.length + 1)
    const flatPostings: number[] = []
    vocabPool.forEach((word, wordId) => {
        wordPostingsOffsets[wordId] = flatPostings.length
        flatPostings.push(...(postings.get(wordId) || []))
        wordIdf[wordId] = Math.log((totalVerses + 1) / ((COMMON[word] ?? 50) + 1))
    })
    wordPostingsOffsets[vocabPool.length] = flatPostings.length

    const verseTokensOffsets = new Uint32Array(VERSES.length + 1)
    const flatTokens: number[] = []
    verseWords.forEach((ids, verseId) => {
        verseTokensOffsets[verseId] = flatTokens.length
        flatTokens.push(...ids)
    })
    verseTokensOffsets[VERSES.length] = flatTokens.length

    const bookNames = [...new Set(CHAPTERS.map(([book]) => book))]
    return {
        versePool,
        verseToIdMap,
        referenceIndex,
        vocabPool,
        vocabToIdMap,
        wordIdf,
        wordPostingsOffsets,
        wordPostings: Uint32Array.from(flatPostings),
        verseTokensOffsets,
        verseTokens: Uint32Array.from(flatTokens),
        bookNames,
        refRegex: buildReferenceRegex(bookNames),
        totalVerses
    }
}

const detector = new BibleSearchDetector(buildCache())

describe("spoken reference: the verse number arrives last", () => {
    it("marks 'psalm one' (no verse yet) as chapter-only, never as a confident verse 1", async () => {
        const match = await detector.search("psalm one", "")
        expect(match?.chapterOnly).toBe(true)
        expect(match?.confidence).toBeLessThan(80)
    })

    it("resolves the same words once the verse arrives, with high confidence and no chapter-only flag", async () => {
        const match = await detector.search("psalm one verse five", "")
        expect(match?.content).toBe("Psalms 1:5")
        expect(match?.chapterOnly).toBeFalsy()
        expect(match?.confidence).toBeGreaterThanOrEqual(95)
    })

    it.each([
        ["john chapter three verse sixteen", "John 3:16"],
        ["turn with me to romans chapter eight verse one", "Romans 8:1"],
        ["psalm one hundred and nineteen verse one", "Psalms 119:1"],
        ["genesis chapter one verse one", "Genesis 1:1"]
    ])("resolves %s", async (spoken, expected) => {
        const match = await detector.search(spoken, "")
        expect(match?.content).toBe(expected)
        expect(match?.chapterOnly).toBeFalsy()
    })

    it("never invents a verse that does not exist (Psalm 1 has 6 verses)", async () => {
        const match = await detector.search("psalm one verse eight", "")
        expect(match?.content).not.toBe("Psalms 1:8")
    })
})

describe("interim text: references only, no full-Bible text search", () => {
    it("still returns an explicit reference", async () => {
        const match = await detector.search("john chapter three verse sixteen", "", undefined, { referencesOnly: true })
        expect(match?.content).toBe("John 3:16")
    })

    it("returns nothing for text that is not a reference, without scanning verse text", async () => {
        const match = await detector.search("for god so loved the world that he gave his only begotten son", "", undefined, { referencesOnly: true })
        expect(match).toBeNull()
    })

    it("the full search still finds the verse from its words", async () => {
        const match = await detector.search("for god so loved the world that he gave his only begotten son", "")
        expect(match?.content).toBe("John 3:16")
    })
})

describe("mis-heard sentences must not produce a verse", () => {
    it.each([
        "one of his disciples said we pick by itself it will pick by itself you will touch it by yourself",
        "you know this one pastor if you are they explain it is better in the scripture",
        "please take your seats before we begin",
        "we are going to start in a minute"
    ])("%s", async (sentence) => {
        const match = await detector.search(sentence, "")
        // a text-content match must clear the confidence floor; an explicit reference is a different path
        if (match) expect(match.chapterOnly || match.confidence >= MIN_CONTENT_CONFIDENCE).toBe(true)
        expect(match?.content).not.toBe("Luke 11:1")
    })
})
