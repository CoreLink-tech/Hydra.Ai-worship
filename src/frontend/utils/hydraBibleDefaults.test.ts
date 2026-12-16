import { describe, expect, it } from "vitest"
import { findLocalKjvId } from "./hydraBibleDefaults"

describe("local King James lookup", () => {
    it("never picks the online King James", () => {
        const list = { online: { name: "King James (Authorised) Version", api: true } }
        expect(findLocalKjvId(list)).toBeNull()
    })

    it("picks the offline KJV entry", () => {
        const list = { online: { name: "King James (Authorised) Version", api: true }, local: { name: "KJV" } }
        expect(findLocalKjvId(list)).toBe("local")
    })

    it("accepts a file-style name and ignores collections", () => {
        const list = { group: { name: "KJV", collection: { versions: [] } }, local: { name: "KJV.fsb" } }
        expect(findLocalKjvId(list)).toBe("local")
    })

    it("handles empty data", () => {
        expect(findLocalKjvId(null)).toBeNull()
        expect(findLocalKjvId({})).toBeNull()
    })
})
