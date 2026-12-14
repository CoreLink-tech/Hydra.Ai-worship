import type { PresentationController } from "../presentation/controller"
import { parseVoiceCommand, type ScriptureReference } from "./voiceCommands"

export type HydraCommandEffects = {
    openScripture: (reference: ScriptureReference) => void
    blackScreen?: () => void
    clearScreen?: () => void
    startPresentation?: () => void
}

export class HydraCommandEngine {
    constructor(private controller: PresentationController, private effects: HydraCommandEffects) {}

    handleTranscript(transcript: string) {
        const command = parseVoiceCommand(transcript)
        if (!command) return null

        switch (command.type) {
            case "open-scripture":
                this.effects.openScripture(command.reference)
                break
            case "next-slide":
            case "next-verse":
                this.controller.next()
                break
            case "previous-slide":
            case "previous-verse":
                this.controller.previous()
                break
            case "start-presentation":
                this.effects.startPresentation?.()
                break
            case "black-screen":
                this.effects.blackScreen?.()
                break
            case "clear-screen":
                this.effects.clearScreen?.()
                break
        }
        return command
    }
}
