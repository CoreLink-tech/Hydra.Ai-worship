import { writable } from "svelte/store"

const savedSimpleMode = typeof localStorage === "undefined" ? null : localStorage.getItem("hydra_simple_mode")
export const hydraSimpleMode = writable(savedSimpleMode !== "false")
export const hydraBlanked = writable(false)
export const hydraSpeechOpen = writable(false)
export const hydraSpeechSetupOpen = writable(false)

hydraSimpleMode.subscribe((enabled) => {
    if (typeof localStorage !== "undefined") localStorage.setItem("hydra_simple_mode", String(enabled))
})
