// Turns a clean voice recording into what a church mixer feed can sound like,
// so the speech test can check detection survives each fault. Needs ffmpeg on PATH.
import { execFileSync } from "node:child_process"
import fs from "node:fs"

const source = process.argv[2] || "test-audio/john316.m4a"
const outDir = process.argv[3] || "test-audio/mixer"
fs.mkdirSync(outDir, { recursive: true })

// pad 1 s of room tone either side, as a live feed never starts exactly on the word
const pad = "adelay=1000|1000,apad=pad_dur=1"
export const MIXER_VARIANTS = [
    { name: "line-48k-stereo", about: "mixer line out, 48 kHz stereo", filter: `${pad}`, rate: 48000, channels: 2 },
    { name: "quiet-gain", about: "fader too low (-24 dB)", filter: `${pad},volume=-24dB` },
    { name: "hot-clipped", about: "gain too hot, hard clipping", filter: `${pad},volume=18dB,alimiter=limit=0.5:level=false,volume=6dB` },
    { name: "mains-hum", about: "50 Hz ground-loop hum", mix: "sine=frequency=50:sample_rate=48000,volume=0.08" },
    { name: "room-noise", about: "congregation and fans (moderate pink noise)", mix: "anoisesrc=color=pink:sample_rate=48000:amplitude=0.05" },
    { name: "heavy-room-noise", about: "loud congregation, noise close to voice level", mix: "anoisesrc=color=pink:sample_rate=48000:amplitude=0.2" },
    { name: "music-bed", about: "keyboard pad under the preacher", mix: "sine=frequency=220:sample_rate=48000,volume=0.06[a];sine=frequency=277:sample_rate=48000,volume=0.05[b];[a][b]amix=inputs=2" },
    { name: "hall-echo", about: "reverberant hall picked up by the pulpit mic", filter: `${pad},aecho=0.8:0.7:60|120:0.35|0.2` },
    { name: "thin-cable", about: "band-limited cheap cable or phone feed", filter: `${pad},highpass=f=300,lowpass=f=3400` }
]

for (const v of MIXER_VARIANTS) {
    const out = `${outDir}/${v.name}.wav`
    const rate = String(v.rate || 16000)
    const channels = String(v.channels || 1)
    const args = ["-hide_banner", "-loglevel", "error", "-y", "-i", source]
    if (v.mix) args.push("-filter_complex", `[0:a]aresample=48000,${pad}[v];${v.mix.includes("[a]") ? v.mix : `${v.mix}[n]`}${v.mix.includes("[a]") ? "[n]" : ""};[v][n]amix=inputs=2:duration=first:normalize=0`)
    else args.push("-af", v.filter)
    args.push("-ar", rate, "-ac", channels, "-c:a", "pcm_s16le", out)
    execFileSync("ffmpeg", args, { stdio: "inherit" })
    console.log(`made ${out}: ${v.about}`)
}
