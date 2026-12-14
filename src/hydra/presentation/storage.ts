import { normalizePresentation, type HydraPresentation } from "./model"

export function serializePresentation(presentation: HydraPresentation): string {
    return JSON.stringify(presentation, null, 2) + "\n"
}

export function parsePresentation(source: string): HydraPresentation {
    try {
        return normalizePresentation(JSON.parse(source))
    } catch (error) {
        const message = error instanceof Error ? error.message : "Invalid presentation file"
        throw new Error(`Could not load presentation: ${message}`)
    }
}
