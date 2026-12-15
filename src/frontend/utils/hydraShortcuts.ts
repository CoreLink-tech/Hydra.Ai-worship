import { get } from "svelte/store"
import { toggleOutputs } from "../components/helpers/output"
import { hydraBlanked } from "../hydraStore"
import { nextBlankState } from "./hydraBlank"

export function hydraKeydown(event: KeyboardEvent): boolean {
    if (event.key !== "F8") return false
    event.preventDefault()
    if (event.repeat) return true

    toggleOutputs()
    hydraBlanked.set(nextBlankState(get(hydraBlanked)))
    return true
}
