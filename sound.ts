namespace aiLab {
    export enum SoundType {
        //% block="quiet / unsure"
        Quiet = 0,
        //% block="clap"
        Clap = 1,
        //% block="whistle"
        Whistle = 2,
        //% block="voice"
        Voice = 3
    }

    let aCurrent = -1
    let aLevel = 0
    let aCount = 0

    // A1: 1 + classId(0..12) * 101 + level(0..100), max 1313. Class 0 = quiet/unsure.
    //% blockHidden=true
    export function _acceptSound(n: number): void {
        if (n < 1 || n > 1313 || n % 1 != 0) return
        let next = Math.idiv(n - 1, 101)
        aLevel = (n - 1) % 101
        aCount = next == 0 ? 0 : next == aCurrent ? aCount + 1 : 1
        if (next != aCurrent) {
            aCurrent = next
            control.raiseEvent(32212, next + 1)
            control.raiseEvent(32213, 1)
        }
        control.raiseEvent(32214, 1)
    }

    /**
     * Run code when the recognized sound changes to the selected built-in sound type.
     */
    //% blockId=ailab_sound_on_type block="on sound AI %sound"
    //% group="Sound AI · Events" weight=72
    export function onSoundType(sound: SoundType, handler: () => void): void {
        startBridge()
        control.onEvent(32212, sound + 1, handler)
    }

    /**
     * Run code when the sound AI result changes to class 1 to 12 (or 0 for quiet/unsure).
     */
    //% blockId=ailab_sound_on block="on sound AI class %classId"
    //% classId.min=0 classId.max=12 classId.defl=1
    //% group="Sound AI · Events" weight=71
    export function onSoundClass(classId: number, handler: () => void): void {
        if (classId < 0 || classId > 12 || classId != Math.floor(classId)) return
        startBridge()
        control.onEvent(32212, classId + 1, handler)
    }

    /**
     * Run code whenever the sound AI result changes.
     */
    //% blockId=ailab_sound_change block="on sound AI result changed"
    //% group="Sound AI · Events" weight=70
    export function onSoundChanged(handler: () => void): void {
        startBridge()
        control.onEvent(32213, 1, handler)
    }

    /**
     * Run code on every incoming sound AI update from the browser.
     */
    //% blockId=ailab_sound_frame block="on every sound AI update"
    //% group="Sound AI · Events" weight=69
    export function onSoundFrame(handler: () => void): void {
        startBridge()
        control.onEvent(32214, 1, handler)
    }

    /**
     * True when the current sound matches the selected built-in sound type.
     */
    //% blockId=ailab_sound_is_type block="sound AI is %sound"
    //% group="Sound AI · Conditions & Results" weight=68
    export function isSoundType(sound: SoundType): boolean {
        return aCurrent == sound
    }

    /**
     * True when the current sound AI result equals the given class number (1 to 12).
     */
    //% blockId=ailab_sound_is block="sound AI result is class %classId"
    //% classId.min=1 classId.max=12 classId.defl=1
    //% group="Sound AI · Conditions & Results" weight=67
    export function isSoundClass(classId: number): boolean {
        return aCurrent == classId
    }

    /**
     * True when the sound AI strength/score is at least the given threshold (0 to 100).
     */
    //% blockId=ailab_sound_min block="sound AI score >= %limit"
    //% limit.min=0 limit.max=100 limit.defl=70
    //% group="Sound AI · Conditions & Results" weight=66
    export function soundScoreAtLeast(limit: number): boolean {
        return aCurrent >= 0 && aLevel >= limit
    }

    /**
     * True when the same non-quiet sound class was received at least N times in a row.
     */
    //% blockId=ailab_sound_stable block="same sound class %times times in a row"
    //% times.min=1 times.max=10 times.defl=2
    //% group="Sound AI · Conditions & Results" weight=65
    export function soundStable(times: number): boolean {
        return aCount > 0 && aCount >= times
    }

    /**
     * Sound AI class number (1 to 12), or 0 if quiet/unsure.
     */
    //% blockId=ailab_sound_class block="sound AI class number"
    //% group="Sound AI · Conditions & Results" weight=64
    export function soundClass(): number {
        return Math.max(0, aCurrent)
    }

    /**
     * Sound AI confidence/level score from 0 to 100.
     */
    //% blockId=ailab_sound_level block="sound AI score (0–100)"
    //% group="Sound AI · Conditions & Results" weight=63
    export function soundScore(): number {
        return aLevel
    }

    /**
     * Consecutive count of the same non-quiet sound class.
     */
    //% blockId=ailab_sound_streak block="same sound class streak"
    //% group="Sound AI · Conditions & Results" weight=62
    export function soundStreak(): number {
        return aCount
    }
}
