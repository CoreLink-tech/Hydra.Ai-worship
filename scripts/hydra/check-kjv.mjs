import fs from "node:fs"

const file = process.argv[2]
if (!file) throw new Error("Usage: check-kjv.mjs <KJV.fsb>")
const [, bible] = JSON.parse(fs.readFileSync(file, "utf8"))

function get(bookNumber, chapterNumber, verseNumber) {
    const book = bible.books.find((item) => item.number === bookNumber)
    const chapter = book?.chapters.find((item) => item.number === chapterNumber)
    return chapter?.verses.find((item) => item.number === verseNumber)?.text
}

const checks = [
    [43, 3, 16, "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life."],
    [19, 23, 1, "The LORD is my shepherd; I shall not want."],
    [17, 8, 9, null],
    [66, 22, 21, "The grace of our Lord Jesus Christ be with you all. Amen."]
]

if (bible.books.length !== 66) throw new Error(`Expected 66 books, found ${bible.books.length}`)
const verseCount = bible.books.reduce((sum, book) => sum + book.chapters.reduce((chapterSum, chapter) => chapterSum + chapter.verses.length, 0), 0)
if (verseCount !== 31102) throw new Error(`Expected 31102 verses, found ${verseCount}`)

for (const [book, chapter, verse, expected] of checks) {
    const text = get(book, chapter, verse)
    if (!text) throw new Error(`Missing ${book}:${chapter}:${verse}`)
    if (expected && text !== expected) throw new Error(`Text mismatch at ${book}:${chapter}:${verse}: ${text}`)
}

const esther = get(17, 8, 9)
if (esther.length < 500) throw new Error(`Esther 8:9 is unexpectedly short: ${esther.length}`)
console.log(`KJV OK: ${bible.books.length} books, ${verseCount} verses, all reference checks passed`)
