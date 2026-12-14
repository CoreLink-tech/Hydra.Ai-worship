export type ScriptureReference = {
    book: string
    chapter: number
    verse?: number
}

export type HydraVoiceCommand =
    | { type: "open-scripture"; reference: ScriptureReference }
    | { type: "next-verse" }
    | { type: "previous-verse" }
    | { type: "next-slide" }
    | { type: "previous-slide" }
    | { type: "start-presentation" }
    | { type: "black-screen" }
    | { type: "clear-screen" }

const numberWords: Record<string, number> = {
    zero: 0,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    eleven: 11,
    twelve: 12,
    thirteen: 13,
    fourteen: 14,
    fifteen: 15,
    sixteen: 16,
    seventeen: 17,
    eighteen: 18,
    nineteen: 19,
    twenty: 20,
    thirty: 30,
    forty: 40,
    fifty: 50,
    sixty: 60,
    seventy: 70,
    eighty: 80,
    ninety: 90
}

const bookAliases: Array<[RegExp, string]> = [
    [/^(?:first|1)\s+john$/i, "1 John"],
    [/^(?:second|2)\s+john$/i, "2 John"],
    [/^(?:third|3)\s+john$/i, "3 John"],
    [/^(?:first|1)\s+corinthians?$/i, "1 Corinthians"],
    [/^(?:second|2)\s+corinthians?$/i, "2 Corinthians"],
    [/^ps(?:alm|alms)?$/i, "Psalms"],
    [/^rom(?:ans)?$/i, "Romans"],
    [/^john$/i, "John"]
]

export function parseVoiceCommand(input: string): HydraVoiceCommand | null {
    const text = normalize(input)
    if (!text) return null

    if (/^(?:next|advance)(?:\s+verse)?$/.test(text)) return { type: "next-verse" }
    if (/^(?:previous|prev|back)(?:\s+verse)?$/.test(text)) return { type: "previous-verse" }
    if (/^(?:next)\s+slide$/.test(text)) return { type: "next-slide" }
    if (/^(?:previous|prev)\s+slide$/.test(text)) return { type: "previous-slide" }
    if (/^(?:start|begin)\s+presentation$/.test(text)) return { type: "start-presentation" }
    if (/^(?:black|blank)\s+screen$/.test(text)) return { type: "black-screen" }
    if (/^(?:clear|restore)\s+screen$/.test(text)) return { type: "clear-screen" }

    const scriptureText = text.replace(/^(?:open|display|go\s+to|take\s+me\s+to)\s+/, "")
    return parseScriptureReference(scriptureText)
}

export function parseScriptureReference(input: string): HydraVoiceCommand | null {
    const text = normalize(input)
    const match = text.match(/^(.+?)\s+(?:chapter\s+)?([\w-]+)(?::\s*|\s+(?:verse\s+)?)?([\w-]+)?$/)
    if (!match) return null

    const book = resolveBook(match[1])
    const chapter = parseNumber(match[2])
    const verse = match[3] ? parseNumber(match[3]) : undefined
    if (!book || chapter === null || chapter < 1) return null
    if (match[3] && (verse === null || verse === undefined || verse < 1)) return null

    const reference: ScriptureReference = { book, chapter }
    if (typeof verse === "number") reference.verse = verse
    return { type: "open-scripture", reference }
}

function normalize(input: string) {
    return input
        .toLowerCase()
        .replace(/[.,!?]/g, "")
        .replace(/\s+/g, " ")
        .trim()
}

function resolveBook(value: string) {
    const book = value.trim()
    for (const [pattern, canonical] of bookAliases) {
        if (pattern.test(book)) return canonical
    }
    return /^[a-z]+(?:\s+[a-z]+)?$/i.test(book) ? book.replace(/\b\w/g, (letter) => letter.toUpperCase()) : null
}

function parseNumber(value: string): number | null {
    if (/^\d+$/.test(value)) return Number(value)
    if (numberWords[value] !== undefined) return numberWords[value]
    const parts = value.split(/[- ]/).filter(Boolean)
    if (parts.length === 2 && numberWords[parts[0]] >= 20 && numberWords[parts[1]] > 0 && numberWords[parts[1]] < 10) return numberWords[parts[0]] + numberWords[parts[1]]
    return null
}
