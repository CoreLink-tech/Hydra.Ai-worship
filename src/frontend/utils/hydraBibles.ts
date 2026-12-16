import { get } from "svelte/store"
import { uid } from "uid"
import { Main } from "../../types/IPC/Main"
import { requestMain } from "../IPC/main"
import { drawerTabsData, scriptures } from "../stores"
import { findLocalKjvId } from "./hydraBibleDefaults"

const KJV_LABEL = "King James Version (KJV)"

let started = false

// The installer copies KJV.fsb into the Bibles folder, but FreeShow only lists Bibles that are
// in its settings. Register the file, then make it the Scripture drawer's selected Bible.
export async function ensureLocalKjv() {
    if (started) return
    started = true

    try {
        const files: { name: string }[] = (await requestMain(Main.READ_BIBLES_FOLDER)) || []
        if (!files.some((file) => String(file.name).toLowerCase() === "kjv")) {
            console.warn("Hydra: KJV.fsb not found in the Bibles folder")
            return
        }

        let id = findLocalKjvId(get(scriptures) as any)
        if (!id) {
            const newId = uid()
            id = newId
            scriptures.update((a: any) => {
                a[newId] = { name: "KJV", customName: KJV_LABEL }
                return a
            })
        } else {
            const existingId = id
            scriptures.update((a: any) => {
                if (!a[existingId].customName) a[existingId].customName = KJV_LABEL
                return a
            })
        }

        const kjvId = id
        drawerTabsData.update((a: any) => {
            if (!a.scripture) a.scripture = { enabled: true, activeSubTab: null }
            a.scripture.activeSubTab = kjvId
            return a
        })
        console.info("Hydra: local King James selected as the default Bible")
    } catch (err) {
        console.error("Hydra: could not register the local King James:", err)
    }
}
