export const HYDRA_PRESENTATION_SCHEMA = 1

export type SlideBackground = { kind: "solid"; color: string } | { kind: "image"; path: string }

export interface HydraSlide {
    id: string
    title: string
    body: string
    background: SlideBackground
}

export interface HydraPresentation {
    schema: typeof HYDRA_PRESENTATION_SCHEMA
    id: string
    name: string
    slides: HydraSlide[]
    selectedSlideId: string | null
}

export function createSlide(input: Partial<HydraSlide> = {}): HydraSlide {
    return {
        id: input.id || crypto.randomUUID(),
        title: input.title || "Untitled slide",
        body: input.body || "",
        background: input.background || { kind: "solid", color: "#101418" }
    }
}

export function createPresentation(name = "Untitled presentation"): HydraPresentation {
    const firstSlide = createSlide({ title: "Welcome", body: "Add your first message" })
    return {
        schema: HYDRA_PRESENTATION_SCHEMA,
        id: crypto.randomUUID(),
        name,
        slides: [firstSlide],
        selectedSlideId: firstSlide.id
    }
}

export function clonePresentation(presentation: HydraPresentation): HydraPresentation {
    return JSON.parse(JSON.stringify(presentation)) as HydraPresentation
}

export function normalizePresentation(value: unknown): HydraPresentation {
    if (!value || typeof value !== "object") throw new Error("Presentation must be an object")
    const candidate = value as Partial<HydraPresentation>
    if (candidate.schema !== HYDRA_PRESENTATION_SCHEMA) throw new Error("Unsupported presentation schema")
    if (typeof candidate.name !== "string" || !Array.isArray(candidate.slides)) throw new Error("Invalid presentation shape")

    const slides = candidate.slides.map((slide) => {
        if (!slide || typeof slide !== "object") throw new Error("Invalid slide")
        const item = slide as Partial<HydraSlide>
        if (typeof item.id !== "string" || typeof item.title !== "string" || typeof item.body !== "string") throw new Error("Invalid slide shape")
        return createSlide({ id: item.id, title: item.title, body: item.body, background: item.background })
    })

    const selectedSlideId = typeof candidate.selectedSlideId === "string" && slides.some((slide) => slide.id === candidate.selectedSlideId) ? candidate.selectedSlideId : slides[0]?.id || null
    return {
        schema: HYDRA_PRESENTATION_SCHEMA,
        id: typeof candidate.id === "string" ? candidate.id : crypto.randomUUID(),
        name: candidate.name,
        slides,
        selectedSlideId
    }
}
