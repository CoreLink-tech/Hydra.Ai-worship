import fs from "fs"
import path from "path"
import { createRequire } from "module"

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

function transcribe(file) {
    const samples = readWav(file)
    const stream = recognizer.createStream()
    stream.acceptWaveform({ sampleRate: SAMPLE_RATE, samples })
    while (recognizer.isReady(stream)) recognizer.decode(stream)
    stream.acceptWaveform({ sampleRate: SAMPLE_RATE, samples: new Float32Array(SAMPLE_RATE * 2) })
    while (recognizer.isReady(stream)) recognizer.decode(stream)
    return (recognizer.getResult(stream).text || "").trim()
}

const cases = [
    { file: "test-audio/john316.wav", must: [["john"], ["3", "three"], ["16", "sixteen"]], label: "John 3:16" },
    { file: "test-audio/genesis11.wav", must: [["genesis"], ["1", "one"]], label: "Genesis 1:1" }
]

const lines = [`Speech audio test ${new Date().toISOString()}`]
let failed = false
for (const item of cases) {
    const text = transcribe(item.file)
    const lower = text.toLowerCase()
    const ok = text.length > 0 && item.must.every((options) => options.some((word) => new RegExp(`\\b${word}\\b`).test(lower)))
    lines.push(`${item.label}: ${ok ? "PASS" : "FAIL"}`)
    lines.push(`transcript: ${text || "(empty)"}`)
    if (!ok) failed = true
}
lines.push(`RESULT: ${failed ? "FAIL" : "PASS"}`)
const report = lines.join("\n")
fs.writeFileSync("speech-audio-results.txt", report + "\n")
console.log(report)
if (failed) process.exit(1)
