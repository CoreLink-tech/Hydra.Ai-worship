// ----- Hydra.AI Worship -----
// Svelte app entry point. Based on FreeShow by ChurchApps (GPL-3.0).

import "svelte"
import { set_raf } from "svelte/internal"
import App from "./App.svelte"

set_raf((cb: (time: number) => void) => requestAnimationFrame(() => cb(performance.now())))

const app = new App({ target: document.body })

export default app
