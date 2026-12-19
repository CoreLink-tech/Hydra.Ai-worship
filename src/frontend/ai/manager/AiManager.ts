import { get, type Unsubscriber } from "svelte/store"
import { uid } from "uid"
import type { AiSuggestion, MatchResult } from "../../../types/ai/Ai"
import type { ConfidenceLevels } from "../../../types/ai/AiSettings"
import { startScripture } from "../../components/actions/apiHelper"
import { keysToID } from "../../components/helpers/array"
import { getFirstActiveOutput } from "../../components/helpers/output"
import { setActiveScripture } from "../../converters/bible"
import { ai, aiSmartAction, aiSuggestions, drawerTabsData, outputs, scriptures } from "../../stores"
import { newToast } from "../../utils/common"
import { getLLMManager } from "../llm/llmManager"
import { BibleCacheManager } from "../scripture/BibleCacheManager"
import { detectBibleVersion } from "../scripture/BibleVersionDetector"
import { isReferenceWithin } from "../scripture/references"

export class AiManager {
    private static lastMatch: number = 0
    private static MAX_LLM_REQUEST_AFTER_MATCH = 5000
    private static latestSearchId: number = 0
    // Hydra: interim (reference-only) searches count separately, so a stream of them never cancels a full search that is still running
    private static latestInterimSearchId: number = 0

    // interim = the last word is still being decoded: only the cheap spoken-reference check runs on it
    static async processSTTChunk(chunk: { chunkWithOverlap: string; newWordsCount: number; confidence?: number; interim?: boolean }) {
        this.preload()

        const interim = !!chunk.interim
        const searchId = interim ? ++this.latestInterimSearchId : ++this.latestSearchId
        const isCancelled = () => searchId !== (interim ? this.latestInterimSearchId : this.latestSearchId)

        const startedAt = performance.now()
        const stringMatch = await this.stringDetection(chunk.chunkWithOverlap, isCancelled, chunk.interim)
        if (isCancelled()) return

        const took = Math.round(performance.now() - startedAt)
        if (stringMatch || took >= 30) console.info(`[hydra-timing] detection ${took} ms${chunk.interim ? " (interim)" : ""} -> ${stringMatch?.content ?? "no match"}`)

        // book and chapter without a verse: wait for the speaker instead of showing verse 1.
        // If the verse never comes, offer verse 1 as a suggestion only (50 or below never auto-plays).
        if (stringMatch?.chapterOnly) {
            this.holdMatch({ ...stringMatch, confidence: 50, chapterOnly: false }, this.CHAPTER_HOLD_MS)
            return
        }

        // a reference read from interim text can still change in its last word ("twenty" -> "twenty one"),
        // so show it only if nothing newer arrives for a moment. The final text shows it immediately.
        if (stringMatch && interim) {
            this.holdMatch(stringMatch, this.INTERIM_CONFIRM_MS)
            return
        }

        if (stringMatch) {
            this.clearHold() // a final match supersedes anything still waiting
            this.newMatch(stringMatch)
            this.lastMatch = Date.now()
            return
        }

        if (chunk.interim) return
        if (this.lastMatch && Date.now() - this.lastMatch < this.MAX_LLM_REQUEST_AFTER_MATCH) return

        const llmManager = getLLMManager()
        if (!llmManager) return

        // only report to LLM if nothing is auto detected
        const llmMatch = await llmManager.detectMatch(chunk)
        if (llmMatch) {
            this.newMatch(llmMatch)
            this.lastMatch = Date.now()
        }
    }

    private static async stringDetection(textChunk: string, isCancelled?: () => boolean, interim = false) {
        const scriptureMatch = await this.globalBibleDetection(textChunk, isCancelled, interim)
        if (scriptureMatch) return scriptureMatch
        if (interim) return null

        const scriptureVersionMatch = await detectBibleVersion(textChunk, isCancelled)
        if (scriptureVersionMatch) return scriptureVersionMatch

        return null
    }

    private static isPreloadStarted: boolean = false
    // Hydra: called when listening starts (not on the first spoken chunk), so the search index is ready before anyone speaks
    static preload() {
        if (this.isPreloadStarted) return
        this.isPreloadStarted = true

        const localScriptureIds = this.getLocalScriptureIds()

        // the Bible on screen first: every spoken reference is checked against it
        let activeBibleId = get(drawerTabsData)?.scripture?.activeSubTab
        const activeData = activeBibleId ? get(scriptures)[activeBibleId] : null
        if (activeData?.collection?.versions?.length) activeBibleId = activeData.collection.versions[0]
        if (activeBibleId && localScriptureIds.includes(activeBibleId)) BibleCacheManager.getCache(activeBibleId)

        BibleCacheManager.preloadAllInBackground(localScriptureIds)
    }

    // One match waits here at a time; a newer match replaces it, so a half-spoken reference never reaches the screen.
    // The model decodes in steps of about a second, so a missing verse number gets longer than one step.
    private static holdTimer: ReturnType<typeof setTimeout> | null = null
    private static CHAPTER_HOLD_MS = 1500
    private static INTERIM_CONFIRM_MS = 500
    private static holdMatch(match: MatchResult, ms: number) {
        this.clearHold()
        this.holdTimer = setTimeout(() => {
            this.holdTimer = null
            this.newMatch(match)
            this.lastMatch = Date.now()
        }, ms)
    }
    private static clearHold() {
        if (!this.holdTimer) return
        clearTimeout(this.holdTimer)
        this.holdTimer = null
    }

    private static getLocalScriptureIds() {
        return keysToID(get(scriptures))
            .filter((a) => !a.api && !a.collection)
            .map((a) => a.id)
    }

    private static scriptureAlerted: boolean = false
    private static async globalBibleDetection(textChunk: string, isCancelled?: () => boolean, interim = false) {
        let activeBibleId = get(drawerTabsData)?.scripture?.activeSubTab
        if (!activeBibleId) return null

        let scriptureData = get(scriptures)[activeBibleId]
        // if it's a collection, use the first version only for detection
        if (scriptureData?.collection?.versions?.length) {
            activeBibleId = scriptureData.collection.versions[0]
            scriptureData = get(scriptures)[activeBibleId]
        }
        if (!scriptureData || scriptureData.collection) return null

        if (scriptureData.api) {
            if (!this.scriptureAlerted) newToast("Please use a local Bible instead of an API Bible for the auto detection!")
            this.scriptureAlerted = true
            return null
        }

        const match = await this.bibleDetection(activeBibleId, textChunk, isCancelled, interim)
        if (!match) return null

        // reference type matches stays on the active scripture
        if (match.scriptureMatchType !== "content") return match

        let highestConfidence = match.confidence || 0

        // Non-blocking concurrent scan
        Promise.all(
            this.getLocalScriptureIds().map(async (id) => {
                // already checked
                if (id === activeBibleId) return

                const otherMatch = await this.bibleDetection(id, textChunk, isCancelled)
                if (otherMatch?.confidence && otherMatch.confidence > highestConfidence) {
                    highestConfidence = otherMatch.confidence
                    this.newMatch({ ...otherMatch, scriptureIsNewTranslation: true })
                }
            })
        )

        return match
    }

    private static async bibleDetection(id: string, textChunk: string, isCancelled?: () => boolean, interim = false) {
        const bibleCache = await BibleCacheManager.getCache(id)
        if (!bibleCache || isCancelled?.()) return null

        const match = await bibleCache.search(textChunk, AiManager.liveContent, isCancelled, { referencesOnly: interim })
        if (!match) return null

        match.scriptureTranslation = id
        return match
    }

    /////

    static newMatch(match: MatchResult) {
        if (match.type === "empty" || !match.content) return
        if (match.type === "scripture" && AiManager.liveContent === match.content) return

        if (match.type !== "scripture" && match.type !== "scripture_version") return // WIP only scripture is implemented

        let suggestionDraft: any = {
            id: uid(5),
            timestamp: Date.now(),
            content: match.content,
            confidence: match.confidence
        }
        if (match.scriptureIsNewTranslation) suggestionDraft.scriptureTranslation = match.scriptureTranslation

        const trigger = () => this.triggerMatchAction(match)

        if (this.shouldAutoPlay(match)) {
            const suggestion = { ...suggestionDraft, action: "presented" }
            this.addSuggestion(suggestion)

            console.info(`Auto-playing ${match.type}:`, match.content)
            trigger()
            return
        }

        if (match.type === "scripture_version") {
            const suggestion = { ...suggestionDraft, action: "open_scripture", trigger }
            this.addSuggestion(suggestion)
            return
        }

        const suggestion = { ...suggestionDraft, action: "present", trigger }
        this.addSuggestion(suggestion)
    }

    private static alreadySuggested(match: MatchResult): boolean {
        // get suggested, but remove any suggestions that have lower confidence than the current match
        const suggested = get(aiSuggestions)
            .filter((a) => a.content !== match.content || a.confidence >= match.confidence)
            .filter((a) => !isReferenceWithin(match.content, a.content))
            .map((item) => item.content)

        return suggested.includes(match.content)
    }

    private static MAX_AUTO_PLAY_INTERVAL = 30000
    private static shouldAutoPlay(match: MatchResult): boolean {
        if (match.confidence <= 95 && this.alreadySuggested(match)) return false

        if (match.type === "scripture_version") return false
        if (match.type !== "scripture") return false // WIP currently only auto-plays scripture matches

        if (match.type === "scripture" && match.scriptureIsNewTranslation) return false

        // never auto-play low confidence matches
        if (match.confidence <= 50) return false

        const now = Date.now()
        // skip if the output was manually updated recently
        if (this.lastOutputUpdate && now - this.lastOutputUpdate < this.MAX_AUTO_PLAY_INTERVAL) return false

        const confidence = get(ai)[match.type]?.confidence || "ask"
        if (confidence === "ask") return false

        const autoPlay = match.confidence > this.getConfidenceScore(confidence)
        if (autoPlay) this.listenToOutput()
        return autoPlay
    }

    private static getConfidenceScore(confidence: ConfidenceLevels): number {
        if (confidence === "highest") return 95
        if (confidence === "high") return 75
        if (confidence === "medium") return 50
        return 100
    }

    static liveContent: string = ""
    private static triggerMatchAction(match: MatchResult) {
        if (match.type === "scripture_version") {
            if (match.scriptureTranslation) setActiveScripture(match.scriptureTranslation)
        } else if (match.type === "scripture") {
            startScripture({ reference: match.content })
            this.outputUpdate(match.content)
        }
    }

    private static outputUpdate(content: string) {
        this.liveContent = content

        setTimeout(() => {
            // reset output updates when not "manually" played
            this.lastOutputUpdate = 0
        }, 500)
    }

    /////

    private static smartActionTimer: NodeJS.Timeout | null = null
    private static SMART_ACTION_DURATION = 30 * 1000 // 30 seconds
    private static setSmartAction(content: AiSuggestion) {
        aiSmartAction.set(content)

        const TIMEOUT = content.action === "presented" ? 4000 : this.SMART_ACTION_DURATION

        if (this.smartActionTimer) {
            clearTimeout(this.smartActionTimer)
            this.smartActionTimer = null
        }
        this.smartActionTimer = setTimeout(() => {
            this.smartActionTimer = null
            aiSmartAction.update((a) => (a?.id === content.id ? null : a))
        }, TIMEOUT)
    }

    private static SUGGESTION_MAX_AGE = 5 * 60 * 1000 // 5 minutes
    private static SUGGESTION_LIMIT = 15
    private static addSuggestion(content: AiSuggestion) {
        this.setSmartAction(content)

        aiSuggestions.update((list) => {
            const now = Date.now()

            // remove timed out suggestions
            let active = list.filter((a) => now - a.timestamp < this.SUGGESTION_MAX_AGE)

            // remove duplicate suggestions
            active = active.filter((a) => a.id !== content.id && a.content !== content.content)

            return [content, ...active].slice(0, this.SUGGESTION_LIMIT)
        })
    }

    /////

    private static lastOutputUpdate = 0
    private static outputListener: Unsubscriber | null = null
    private static listenToOutput() {
        if (this.outputListener) return

        let initialized = false
        setTimeout(() => (initialized = true), 1000)

        let previousOutput = ""
        this.outputListener = outputs.subscribe(() => {
            const firstOutput = getFirstActiveOutput()
            const slide = firstOutput?.out?.slide || null

            const slideKey = JSON.stringify(slide)
            if (slideKey === JSON.stringify(previousOutput)) return
            previousOutput = slideKey

            if (initialized) this.lastOutputUpdate = Date.now()
        })
    }
}
