export function nextBlankState(current: boolean): boolean {
    return !current
}

export function audienceState(blanked: boolean, hasContent: boolean): "blank" | "live" | "cleared" {
    if (blanked) return "blank"
    return hasContent ? "live" : "cleared"
}
