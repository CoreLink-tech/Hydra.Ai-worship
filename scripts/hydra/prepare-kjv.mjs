import fs from "node:fs"
import path from "node:path"

const inputDir = process.argv[2]
const outputFile = process.argv[3]
if (!inputDir || !outputFile) throw new Error("Usage: prepare-kjv.mjs <usfm-dir> <output.fsb>")

const codes = ["GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO", "ECC", "SNG", "ISA", "JER", "LAM", "EZK", "DAN", "HOS", "JOL", "AMO", "OBA", "JON", "MIC", "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL", "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE", "2PE", "1JN", "2JN", "3JN", "JUD", "REV"]
const names = [
    "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel",
    "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs",
    "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
    "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew",
    "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians",
    "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter",
    "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"
]

const headingMarkers = new Set(["s", "s1", "s2", "s3", "r", "d", "ms", "ms1", "mr", "sp", "h", "toc1", "toc2", "toc3", "mt", "mt1", "mt2", "mt3", "cl", "cp", "rem", "ide", "id", "usfm", "imt", "is", "ip", "ib"])

function cleanText(value) {
    return value
        .replace(/\\f\s[\s\S]*?\\f\*/g, " ")
        .replace(/\\x\s[\s\S]*?\\x\*/g, " ")
        .replace(/\\fig\s[\s\S]*?\\fig\*/g, " ")
        .replace(/\\w\s+([^|\\]+)(?:\|[^\\]*)?\\w\*/g, "$1")
        .replace(/\\[a-z0-9+]+\*?/gi, " ")
        .replace(/\s+/g, " ")
        .replace(/\s+([,.;:!?])/g, "$1")
        .trim()
}

function walk(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name)
        return entry.isDirectory() ? walk(full) : [full]
    })
}

const booksByCode = new Map()
let current = null
let chapter = null
let verse = null

for (const file of walk(inputDir).filter((f) => f.toLowerCase().endsWith(".usfm") || f.toLowerCase().endsWith(".sfm"))) {
    const lines = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)
    for (const line of lines) {
        const idMatch = line.match(/^\\id\s+([A-Z0-9]{3})/i)
        if (idMatch) {
            const code = idMatch[1].toUpperCase()
            const index = codes.indexOf(code)
            current = index >= 0 ? { number: index + 1, name: names[index], chapters: [] } : null
            if (current) booksByCode.set(code, current)
            chapter = null
            verse = null
            continue
        }
        if (!current) continue

        const chapterMatch = line.match(/^\\c\s+(\d+)/)
        if (chapterMatch) {
            chapter = { number: Number(chapterMatch[1]), verses: [] }
            current.chapters.push(chapter)
            verse = null
            continue
        }

        const verseMatch = line.match(/^\\v\s+(\d+)[a-z]?\s*(.*)$/)
        if (verseMatch && chapter) {
            verse = { number: Number(verseMatch[1]), text: cleanText(verseMatch[2]) }
            chapter.verses.push(verse)
            continue
        }

        const marker = line.match(/^\\([a-z0-9]+)/i)?.[1]?.toLowerCase()
        if (marker && headingMarkers.has(marker)) {
            if (marker !== "d" && marker !== "s" && marker !== "s1" && marker !== "r") verse = verse
            if (marker === "d" || marker === "s" || marker === "s1" || marker === "s2" || marker === "r" || marker === "ms" || marker === "mr" || marker === "sp") verse = null
            continue
        }

        if (verse && line.trim()) verse.text = cleanText(`${verse.text} ${line}`)
    }
}

const books = codes.map((code) => booksByCode.get(code)).filter(Boolean)
for (const book of books) {
    for (const chapterData of book.chapters) chapterData.verses = chapterData.verses.filter((v) => v.text)
    book.chapters = book.chapters.filter((c) => c.verses.length)
}

const verseCount = books.reduce((sum, book) => sum + book.chapters.reduce((chapterSum, chapterData) => chapterSum + chapterData.verses.length, 0), 0)
console.log(`Parsed ${books.length} books, ${verseCount} verses`)
if (books.length !== 66) throw new Error(`Expected 66 books, found ${books.length}`)
if (verseCount !== 31102) throw new Error(`Expected 31102 verses, found ${verseCount}`)

const bible = {
    id: "KJV",
    name: "KJV",
    metadata: { abbreviation: "KJV", language: "English" },
    copyright: "King James Version, public domain. Source: eBible.org eng-kjv2006.",
    books
}

fs.mkdirSync(path.dirname(outputFile), { recursive: true })
fs.writeFileSync(outputFile, JSON.stringify(["KJV", bible]))
console.log(`Wrote ${outputFile}`)
