export type ScriptureRefLike = { chapters?: (number | string)[]; verses?: (number | string)[][] } | null | undefined

// Enter may only display what the operator typed (or stepped to with the arrow keys).
export function searchMatchesReference(search: string, ref: ScriptureRefLike, resolved: boolean, stepped = false): boolean {
    if (!resolved || !ref?.chapters?.length || !ref?.verses?.length) return false
    if (stepped) return true

    const numbers = (search.match(/\d+/g) || []).map(Number)
    const hasBookNumber = /^\s*[1-3]\s+[a-z]/i.test(search)
    const typed = numbers.slice(hasBookNumber ? 1 : 0)
    if (typed.length < 2) return false

    const activeChapter = Number(ref.chapters[ref.chapters.length - 1])
    const lastVerses = ref.verses[ref.verses.length - 1] || []
    const activeVerse = Number(String(lastVerses[0] ?? "").split("_")[0])
    return typed[0] === activeChapter && typed[1] === activeVerse
}
