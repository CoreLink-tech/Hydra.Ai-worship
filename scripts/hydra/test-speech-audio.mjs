import fs from "fs"
import path from "path"
import { createRequire } from "module"
import { pathToFileURL } from "url"

const require = createRequire(import.meta.url)
const SAMPLE_RATE = 16000

function readWav(file) {
    const buf = fs.readFileSync(file)
    if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") throw new Error(`${file} is not a WAV`)
    let offset = 12
    let fmt = null
    let data = null
    while (offset + 8 <= buf.length) {
        const id = buf.toString("ascii", offset, offset + 4)
        const size = buf.readUInt32LE(offset + 4)
        const body = offset + 8
        if (id === "fmt ") fmt = { format: buf.readUInt16LE(body), channels: buf.readUInt16LE(body + 2), rate: buf.readUInt32LE(body + 4), bits: buf.readUInt16LE(body + 14) }
        if (id === "data") data = buf.subarray(body, body + size)
        offset = body + size + (size % 2)
    }
    if (!fmt || !data) throw new Error(`${file} has no fmt/data chunk`)
    if (fmt.format !== 1 || fmt.channels !== 1 || fmt.rate !== SAMPLE_RATE || fmt.bits !== 16) throw new Error(`${file} must be PCM16 mono 16 kHz, got ${JSON.stringify(fmt)}`)
    const count = Math.floor(data.length / 2)
    const samples = new Float32Array(count)
    for (let i = 0; i < count; i++) samples[i] = data.readInt16LE(i * 2) / 32768
    return samples
}

const sherpa = require(path.resolve("sherpa-runtime/sherpa-onnx-node"))
const recognizer = new sherpa.OnlineRecognizer({
    featConfig: { sampleRate: SAMPLE_RATE, featureDim: 128 },
    modelConfig: {
        transducer: {
            encoder: path.resolve("speech-model/encoder.int8.onnx"),
            decoder: path.resolve("speech-model/decoder.int8.onnx"),
            joiner: path.resolve("speech-model/joiner.int8.onnx")
        },
        tokens: path.resolve("speech-model/tokens.txt"),
        numThreads: 2,
        provider: "cpu"
    },
    decodingMethod: "greedy_search",
    enableEndpoint: false
})

// Same decode language the app now sends (NemotronTranscriber defaults to "en").
function transcribe(file) {
    const samples = readWav(file)
    const stream = recognizer.createStream()
    stream.setOption("language", "en")
    stream.acceptWaveform({ sampleRate: SAMPLE_RATE, samples })
    stream.acceptWaveform({ sampleRate: SAMPLE_RATE, samples: new Float32Array(SAMPLE_RATE * 4) })
    stream.inputFinished()
    while (recognizer.isReady(stream)) recognizer.decode(stream)
    return { text: (recognizer.getResult(stream).text || "").trim(), seconds: samples.length / SAMPLE_RATE }
}

// The app's own detector, bundled by build-speech-detector.mjs, over the bundled KJV.
const { BibleCacheManager, BibleSearchDetector } = await import(pathToFileURL(path.resolve("speech-detector.bundle.mjs")).href)
const [, bible] = JSON.parse(fs.readFileSync("resources/bibles/KJV.fsb", "utf8"))
bible.books = bible.books.map((book) => ({ ...book, name: book.customName || book.name }))
const detector = new BibleSearchDetector(await BibleCacheManager["buildCacheAsync"](bible))

// Strict: the exact reference, with the verse actually heard (98), not guessed from a chapter (75).
const STRICT_CONFIDENCE = 90
const cases = [
    { file: "test-audio/john316.wav", expect: "John 3:16" },
    { file: "test-audio/genesis11.wav", expect: "Genesis 1:1" }
]

const lines = [`Speech audio test ${new Date().toISOString()}`, `strict: exact reference and confidence >= ${STRICT_CONFIDENCE}`]
let failed = false
for (const item of cases) {
    const { text, seconds } = transcribe(item.file)
    const match = text ? await detector.search(text, "") : null
    const ok = match?.content === item.expect && (match?.confidence || 0) >= STRICT_CONFIDENCE
    lines.push(`${item.expect}: ${ok ? "PASS" : "FAIL"}`)
    lines.push(`  audio: ${seconds.toFixed(2)}s`)
    lines.push(`  transcript: ${text || "(empty)"}`)
    lines.push(`  detected: ${match ? `${match.content} (confidence ${match.confidence})` : "nothing"}`)
    if (!ok) failed = true
}

// Every way a preacher might say a reference, through the same detector.
const phrasings = [
    ["Genesis one verse one", "Genesis 1:1"],
    ["Genesis chapter one verse one", "Genesis 1:1"],
    ["Genesis one one", "Genesis 1:1"],
    ["Genesis chapter one and verse one", "Genesis 1:1"],
    ["the book of Genesis chapter one verse one", "Genesis 1:1"],
    ["John three sixteen", "John 3:16"],
    ["John chapter three verse sixteen", "John 3:16"],
    ["First John one nine", "1 John 1:9"],
    ["first John chapter one verse nine", "1 John 1:9"],
    ["Romans eight one", "Romans 8:1"],
    ["Psalm twenty three one", "Psalms 23:1"],
    ["Psalms twenty three verse one", "Psalms 23:1"],
    ["Psalm one hundred and nineteen verse one hundred and five", "Psalms 119:105"],
    ["Genesis ten one", "Genesis 10:1"],
    ["Revelation twenty one four", "Revelation 21:4"],
    ["Second Corinthians five seventeen", "2 Corinthians 5:17"],
    ["Proverbs three five", "Proverbs 3:5"]
]
let phrasingFails = 0
for (const [spoken, expected] of phrasings) {
    const match = await detector.search(spoken, "")
    const ok = match?.content === expected && match.confidence >= STRICT_CONFIDENCE
    if (!ok) phrasingFails++
    lines.push(`phrasing ${ok ? "PASS" : "FAIL"}: "${spoken}" -> ${match ? `${match.content} (${match.confidence})` : "nothing"}`)
}
lines.push(`phrasings: ${phrasings.length - phrasingFails}/${phrasings.length} passed`)
if (phrasingFails) failed = true

// Mixer feed: the John recording through each fault make-mixer-variants.mjs creates.
// Each is converted to 16 kHz mono as the app's capture does, levelled, transcribed and detected.
const mixerDir = "test-audio/mixer"
if (fs.existsSync(mixerDir)) {
    const { execFileSync, spawnSync } = await import("node:child_process")
    let mixerFails = 0
    const files = fs.readdirSync(mixerDir).filter((f) => f.endsWith(".wav") && !f.endsWith(".16k.wav"))
    for (const file of files) {
        const input = path.join(mixerDir, file)
        const mono = input.replace(/\.wav$/, ".16k.wav")
        execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", mono])
        const probe = spawnSync("ffmpeg", ["-hide_banner", "-i", mono, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" }).stderr || ""
        const peak = probe.match(/max_volume: (-?[\d.]+) dB/)?.[1] ?? "?"
        const mean = probe.match(/mean_volume: (-?[\d.]+) dB/)?.[1] ?? "?"
        const { text } = transcribe(mono)
        const match = text ? await detector.search(text, "") : null
        const ok = match?.content === "John 3:16" && match.confidence >= STRICT_CONFIDENCE
        if (!ok) mixerFails++
        lines.push(`mixer ${ok ? "PASS" : "FAIL"} ${file.replace(".wav", "")} (peak ${peak} dB, mean ${mean} dB): "${text || "(empty)"}" -> ${match ? `${match.content} (${match.confidence})` : "nothing"}`)
    }
    lines.push(`mixer feed: ${files.length - mixerFails}/${files.length} passed`)
    if (mixerFails) failed = true
}

// Preaching with no reference must not trigger a verse by reference.
const quiet = "and the Lord blessed the people and they went home rejoicing"
const quietMatch = await detector.search(quiet, "")
const quietOk = !quietMatch || quietMatch.confidence < 75
lines.push(`no-reference sentence: ${quietOk ? "PASS" : "FAIL"} detected=${quietMatch ? `${quietMatch.content} (${quietMatch.confidence})` : "nothing"}`)
if (!quietOk) failed = true

lines.push(`RESULT: ${failed ? "FAIL" : "PASS"}`)
const report = lines.join("\n")
fs.writeFileSync("speech-audio-results.txt", report + "\n")
console.log(report)
if (failed) process.exit(1)
