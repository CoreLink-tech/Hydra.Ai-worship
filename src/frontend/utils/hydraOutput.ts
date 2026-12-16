import { getActiveOutputs } from "../components/helpers/output"

type OutputEntry = { out?: { slide?: { id?: string }; background?: { path?: string; id?: string }; overlays?: unknown[] } }

// Uses the same selection rule as setOutput, so status and writes agree.
export function getLiveOutput(list: Record<string, OutputEntry> | null | undefined): OutputEntry | null {
    const active = getActiveOutputs((list || {}) as any)?.[0]
    return (active as OutputEntry) || null
}

export function hasLiveContent(output: OutputEntry | null | undefined): boolean {
    return !!(output?.out?.slide?.id || output?.out?.background?.path || output?.out?.background?.id || output?.out?.overlays?.length)
}
