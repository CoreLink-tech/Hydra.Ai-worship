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
