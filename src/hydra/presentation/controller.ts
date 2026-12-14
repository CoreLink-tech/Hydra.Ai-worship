import { clonePresentation, createPresentation, createSlide, type HydraPresentation, type HydraSlide } from "./model"

export type PresentationCommand = "next" | "previous" | "take" | "select"
export type PresentationListener = (state: { draft: HydraPresentation; live: HydraSlide | null }) => void

export class PresentationController {
    private draft: HydraPresentation
    private live: HydraSlide | null = null
    private listeners = new Set<PresentationListener>()

    constructor(initial = createPresentation()) {
        this.draft = clonePresentation(initial)
    }

    subscribe(listener: PresentationListener): () => void {
        this.listeners.add(listener)
        listener(this.snapshot())
        return () => this.listeners.delete(listener)
    }

    snapshot() {
        return { draft: clonePresentation(this.draft), live: this.live ? { ...this.live, background: { ...this.live.background } } : null }
    }

    getDraft() {
        return clonePresentation(this.draft)
    }

    getLive() {
        return this.live ? { ...this.live, background: { ...this.live.background } } : null
    }

    addSlide(input: Partial<HydraSlide> = {}) {
        const slide = createSlide(input)
        this.draft.slides.push(slide)
        this.draft.selectedSlideId = slide.id
        this.emit()
        return slide.id
    }

    updateSlide(id: string, patch: Partial<Pick<HydraSlide, "title" | "body" | "background">>) {
        const slide = this.requireSlide(id)
        Object.assign(slide, patch)
        this.emit()
    }

    removeSlide(id: string) {
        const index = this.draft.slides.findIndex((slide) => slide.id === id)
        if (index < 0) return false
        this.draft.slides.splice(index, 1)
        this.draft.selectedSlideId = this.draft.slides[Math.max(0, index - 1)]?.id || null
        if (this.live?.id === id) this.live = null
        this.emit()
        return true
    }

    moveSlide(id: string, targetIndex: number) {
        const index = this.draft.slides.findIndex((slide) => slide.id === id)
        if (index < 0) return false
        const [slide] = this.draft.slides.splice(index, 1)
        const boundedIndex = Math.max(0, Math.min(targetIndex, this.draft.slides.length))
        this.draft.slides.splice(boundedIndex, 0, slide)
        this.emit()
        return true
    }

    selectSlide(id: string) {
        this.requireSlide(id)
        this.draft.selectedSlideId = id
        this.emit()
    }

    takeLive(id = this.draft.selectedSlideId) {
        if (!id) return null
        const slide = this.requireSlide(id)
        this.live = { ...slide, background: { ...slide.background } }
        this.emit()
        return this.getLive()
    }

    next() {
        return this.navigate(1)
    }

    previous() {
        return this.navigate(-1)
    }

    dispatch(command: PresentationCommand, id?: string) {
        if (command === "next") return this.next()
        if (command === "previous") return this.previous()
        if (command === "take") return this.takeLive(id)
        if (command === "select" && id) return this.selectSlide(id)
        return null
    }

    private navigate(direction: 1 | -1) {
        const currentId = this.live?.id || this.draft.selectedSlideId
        const currentIndex = this.draft.slides.findIndex((slide) => slide.id === currentId)
        const target = this.draft.slides[currentIndex + direction]
        if (!target) return null
        this.draft.selectedSlideId = target.id
        return this.takeLive(target.id)
    }

    private requireSlide(id: string) {
        const slide = this.draft.slides.find((item) => item.id === id)
        if (!slide) throw new Error(`Unknown slide: ${id}`)
        return slide
    }

    private emit() {
        const snapshot = this.snapshot()
        this.listeners.forEach((listener) => listener(snapshot))
    }
}
