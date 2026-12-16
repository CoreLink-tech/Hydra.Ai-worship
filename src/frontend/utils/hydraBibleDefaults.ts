type BibleEntry = { name?: string; customName?: string; api?: boolean; collection?: unknown }

// Finds the bundled, offline King James entry. Online (api) Bibles and collections never count.
export function findLocalKjvId(list: Record<string, BibleEntry> | null | undefined): string | null {
    for (const [id, entry] of Object.entries(list || {})) {
        if (!entry || entry.api || entry.collection) continue
        const name = String(entry.name || "").replace(/\.fsb$/i, "").trim().toLowerCase()
        if (name === "kjv") return id
    }
    return null
}
