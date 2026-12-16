import { writable } from "svelte/store"

// true after an arrow-key verse step, false again as soon as the operator edits the search box
export const scriptureStepped = writable(false)
