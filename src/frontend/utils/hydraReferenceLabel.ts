// Same 66 names, in canon order, as the bundled KJV (scripts/hydra/prepare-kjv.mjs)
const KJV_BOOK_NAMES = [
    "Genesis",
    "Exodus",
    "Leviticus",
    "Numbers",
    "Deuteronomy",
    "Joshua",
    "Judges",
    "Ruth",
    "1 Samuel",
    "2 Samuel",
    "1 Kings",
    "2 Kings",
    "1 Chronicles",
    "2 Chronicles",
    "Ezra",
    "Nehemiah",
    "Esther",
    "Job",
    "Psalms",
    "Proverbs",
    "Ecclesiastes",
    "Song of Solomon",
    "Isaiah",
    "Jeremiah",
    "Lamentations",
    "Ezekiel",
    "Daniel",
    "Hosea",
    "Joel",
    "Amos",
    "Obadiah",
    "Jonah",
    "Micah",
    "Nahum",
    "Habakkuk",
    "Zephaniah",
    "Haggai",
    "Zechariah",
    "Malachi",
    "Matthew",
    "Mark",
    "Luke",
    "John",
    "Acts",
    "Romans",
    "1 Corinthians",
    "2 Corinthians",
    "Galatians",
    "Ephesians",
    "Philippians",
    "Colossians",
    "1 Thessalonians",
    "2 Thessalonians",
    "1 Timothy",
    "2 Timothy",
    "Titus",
    "Philemon",
    "Hebrews",
    "James",
    "1 Peter",
    "2 Peter",
    "1 John",
    "2 John",
    "3 John",
    "Jude",
    "Revelation"
]

type ScriptureReference = { book?: number | string | null; chapters?: (number | string)[]; verses?: (number | string)[][] }

// "1 John 1:9" instead of "Book 62 1:9". Uses the bundled Bible's book name when given, else the standard English name.
export function hydraReferenceLabel(reference: ScriptureReference | undefined, bookNameFromBible = ""): string {
    if (!reference || reference.book === undefined || reference.book === null || reference.book === "") return ""

    const number = Number(reference.book)
    const book = bookNameFromBible || (Number.isFinite(number) ? KJV_BOOK_NAMES[number - 1] : String(reference.book)) || `Book ${reference.book}`
    const chapter = reference.chapters?.[0] ?? ""
    const verses = (reference.verses?.[0] || []).map((v) => String(v).split("_")[0]).filter(Boolean)
    const verseText = verses.length > 1 ? `${verses[0]}-${verses[verses.length - 1]}` : verses[0] || ""

    return `${book} ${chapter}${chapter !== "" && verseText ? ":" + verseText : ""}`.trim()
}
