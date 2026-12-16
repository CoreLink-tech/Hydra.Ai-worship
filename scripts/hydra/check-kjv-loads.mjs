import fs from "node:fs"
import JSONBible from "json-bible"

fs.mkdirSync("screenshots", { recursive: true })
const lines = [`KJV load check ${new Date().toISOString()}`]
let ok = false

try {
    const [, bible] = JSON.parse(fs.readFileSync("resources/bibles/KJV.fsb", "utf8"))
    bible.books = bible.books.map((book) => ({ ...book, name: book.customName || book.name }))
    const instance = await JSONBible(bible)
    const book = await instance.getBook(43)
    const chapter = await book.getChapter(3)
    const text = String(chapter.getVerse(16).getHTML() || "")
    lines.push(`John 3:16 through json-bible: ${text.slice(0, 120)}`)
    ok = /God so loved the world/.test(text)
} catch (error) {
    lines.push(`ERROR ${error?.message || error}`)
}

lines.push(ok ? "RESULT: PASS" : "RESULT: FAIL")
fs.writeFileSync("screenshots/kjv-load-check.txt", lines.join("\n"))
console.log(lines.join("\n"))
process.exit(ok ? 0 : 1)
