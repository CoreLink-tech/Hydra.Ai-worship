import type { ScriptureReference } from "./voiceCommands"

export type HydraConfidencePolicy = "ask" | "highest" | "high" | "medium"

export type ScriptureCandidate = {
    reference: string
    confidence: number
    parsed?: ScriptureReference
}

export type RecognitionStatus = "disabled" | "stopped" | "listening" | "pending-approval" | "error"

export type RecognitionCallbacks = {
    detectScripture: (text: string) => Promise<ScriptureCandidate | null>
    presentScripture: (candidate: ScriptureCandidate) => void
    onCandidate?: (candidate: ScriptureCandidate) => void
    onStatus?: (status: RecognitionStatus, message?: string) => void
}

export class HydraRecognitionCoordinator {
    private enabled = false
    private listening = false
    private pending: ScriptureCandidate | null = null

    constructor(private callbacks: RecognitionCallbacks, private policy: HydraConfidencePolicy = "ask") {}

    setEnabled(enabled: boolean) {
        this.enabled = enabled
        if (!enabled) this.stop()
        else this.callbacks.onStatus?.("stopped")
    }

    setPolicy(policy: HydraConfidencePolicy) {
        this.policy = policy
    }

    start() {
        if (!this.enabled) return false
        this.listening = true
        this.callbacks.onStatus?.("listening")
        return true
    }

    stop() {
        this.listening = false
        this.pending = null
        this.callbacks.onStatus?.(this.enabled ? "stopped" : "disabled")
    }

    getPending() {
        return this.pending
    }

    async handleFinalTranscript(text: string) {
        if (!this.enabled || !this.listening || !text.trim()) return null

        try {
            const candidate = await this.callbacks.detectScripture(text)
            if (!candidate || candidate.confidence <= 50) return null

            if (this.shouldAutoPresent(candidate)) {
                this.callbacks.presentScripture(candidate)
                return { action: "presented" as const, candidate }
            }

            this.pending = candidate
            this.callbacks.onCandidate?.(candidate)
            this.callbacks.onStatus?.("pending-approval")
            return { action: "pending-approval" as const, candidate }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Scripture recognition failed"
            this.callbacks.onStatus?.("error", message)
            return null
        }
    }

    approvePending() {
        if (!this.pending) return false
        const candidate = this.pending
        this.pending = null
        this.callbacks.presentScripture(candidate)
        this.callbacks.onStatus?.("listening")
        return true
    }

    rejectPending() {
        if (!this.pending) return false
        this.pending = null
        this.callbacks.onStatus?.("listening")
        return true
    }

    private shouldAutoPresent(candidate: ScriptureCandidate) {
        if (this.policy === "ask") return false
        if (candidate.confidence <= 50) return false
        return candidate.confidence > this.threshold()
    }

    private threshold() {
        if (this.policy === "highest") return 95
        if (this.policy === "high") return 75
        if (this.policy === "medium") return 50
        return 100
    }
}
