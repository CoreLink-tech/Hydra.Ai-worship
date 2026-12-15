import fs from "node:fs"
import path from "node:path"

const inputDir = process.argv[2]
const outputFile = process.argv[3]
if (!inputDir || !outputFile) throw new Error("Usage: prepare-kjv.mjs <usfm-dir> <output.fsb>")

const names = [
    "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel",
    "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs",
    "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
    "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew",
    "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians",
    "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter",
    "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"
]

function cleanText(value) {
    return value
        .replace(/\\f\s[\s\S]*?\\f\*/g, " ")
        .replace(/\\x\s[\s\S]*?\\x\*/g, " ")
        .replace(/\\fig\s[\s\S]*?\\fig\*/g, " ")
        .replace(/\\w\s+([^|\\]+)(?:\|[^\\]*)?\\w\*/g, "$1")
        .replace(/\\[a-z0-9+]+\*?/gi, " ")
        .replace(/\s+/g, " ")
        .trim()
}

function parseBook(file) {
    const match = path.basename(file).match(/^(\d{2})-/)
    if (!match) return null
    const number = Number(match[1])
    if (number < 1 || number > 66) return null

    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/)
    const chapters = []
    let chapter = null
    let verse = null

    for (const line of lines) {
        const chapterMatch = line.match(/^\\c\s+(\d+)/)
        if (chapterMatch) {
            chapter = { number: Number(chapterMatch[1]), verses: [] }
            chapters.push(chapter)
            verse = null
            continue
        }

        const verseMatch = line.match(/^\\v\s+(\d+)\s*(.*)$/)
        if (verseMatch && chapter) {
            verse = { number: Number(verseMatch[1]), text: cleanText(verseMatch[2]) }
            chapter.verses.push(verse)
            continue
        }

        if (verse && line.trim() && !line.startsWith("\\c ") && !line.startsWith("\\v ")) {
            verse.text = cleanText(`${verse.text} ${line}`)
        }
    }

    for (const chapterData of chapters) chapterData.verses = chapterData.verses.filter((v) => v.text)
    return { number, name: names[number - 1], chapters: chapters.filter((c) => c.verses.length) }
}

function walk(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name)
        return entry.isDirectory() ? walk(full) : [full]
    })
}

const books = walk(inputDir)
    .filter((file) => file.toLowerCase().endsWith(".usfm"))
    .map(parseBook)
    .filter(Boolean)
    .sort((a, b) => a.number - b.number)

const verseCount = books.reduce((sum, book) => sum + book.chapters.reduce((chapterSum, chapter) => chapterSum + chapter.verses.length, 0), 0)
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
console.log(`Wrote ${outputFile}: ${books.length} books, ${verseCount} verses`)
