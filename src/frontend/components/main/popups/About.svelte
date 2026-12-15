<script lang="ts">
    import { version } from "../../../stores"
    import T from "../../helpers/T.svelte"
    import Link from "../../inputs/Link.svelte"

    const assets: { name: string; url: string }[] = [
        { name: "FreeShow (upstream application)", url: "https://github.com/ChurchApps/FreeShow" },
        { name: "Electron", url: "https://www.electronjs.org/" },
        { name: "Svelte", url: "https://svelte.dev/" },
        { name: "NDI SDK", url: "https://ndi.video/" },
        { name: "Blackmagic Design", url: "https://www.blackmagicdesign.com/" }
    ]
</script>

<div style="text-align: center;">
    <div class="logo">
        <div class="hydra-mark" aria-hidden="true">H</div>
        <h1 style="color: var(--text);font-size: 1.7em;">Hydra.AI Worship</h1>
    </div>
    <p style="font-size: 0.8em;margin-top: 2px;opacity: 0.8;">v{$version}</p>
</div>

<hr />

<div class="main">
    <p><strong>Based on FreeShow by ChurchApps (GPL-3.0).</strong></p>
    <p>This is a modified version for offline church use. Source and modification history are available in this repository.</p>
    <p><Link url="https://github.com/CoreLink-tech/Hydra.Ai-worship">Hydra.AI Worship source code</Link></p>

    <hr />

    <div>
        <h5><T id="about.assets" /></h5>
        <div class="links">
            {#each assets as asset}
                <span>• <Link url={asset.url}>{asset.name}</Link></span>
            {/each}
        </div>
    </div>

    <p style="text-align:center;font-size:0.7em;opacity:0.6;margin-top:12px;">Original FreeShow by Kristoffer Vassbø and ChurchApps contributors.</p>
</div>

<style>
    .main { display: flex; flex-direction: column; gap: 8px; }
    .logo { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 0 10px; width: 100%; }
    .hydra-mark { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; font-weight: 800; font-size: 24px; color: white; background: linear-gradient(135deg, #0b6e99, #16b8a6); }
    h5 { color: var(--text); text-transform: uppercase; font-size: 0.9em; margin-bottom: 5px; }
    hr { border: none; height: 2px; margin: 24px 0; background-color: var(--primary-lighter); }
    .links { display: flex; flex-direction: column; gap: 3px; font-size: 0.9em; }
</style>
