namespace aiLab {
    let vCurrent = -1
    let vPercent = 0
    let vCount = 0

    // V1: 1 + classId(0..12) * 101 + percent(0..100), max 1313. Class 0 = unsure.
    //% blockHidden=true
    export function _acceptVision(n: number): void {
        if (n < 1 || n > 1313 || n % 1 != 0) return
        let next = Math.idiv(n - 1, 101)
        vPercent = (n - 1) % 101
        vCount = next == 0 ? 0 : next == vCurrent ? vCount + 1 : 1
        if (next != vCurrent) {
            vCurrent = next
            control.raiseEvent(32012, next + 1)
            control.raiseEvent(32013, 1)
        }
        control.raiseEvent(32014, 1)
    }

    /**
     * Run code when the image AI result changes to the given class (1 to 12, or 0 for unsure).
     */
    //% blockId=ailab_vision_on block="on image AI class %classId"
    //% classId.min=0 classId.max=12 classId.defl=1
    //% group="Image AI · Events" weight=69
    export function onImageClass(classId: number, handler: () => void): void {
        if (classId < 0 || classId > 12 || classId != Math.floor(classId)) return
        startBridge()
        control.onEvent(32012, classId + 1, handler)
    }

    /**
     * Run code whenever the image AI result changes (including the first prediction).
     */
    //% blockId=ailab_vision_change block="on image AI result changed"
    //% group="Image AI · Events" weight=68
    export function onImageChanged(handler: () => void): void {
        startBridge()
        control.onEvent(32013, 1, handler)
    }

    /**
     * Run code on every incoming image AI update from the browser.
     */
    //% blockId=ailab_vision_frame block="on every image AI update"
    //% group="Image AI · Events" weight=67
    export function onImageFrame(handler: () => void): void {
        startBridge()
        control.onEvent(32014, 1, handler)
    }

    /**
     * True when the latest image AI result equals the given class number (1 to 12).
     */
    //% blockId=ailab_vision_is block="image AI result is class %classId"
    //% classId.min=1 classId.max=12 classId.defl=1
    //% group="Image AI · Conditions & Results" weight=62
    export function isImageClass(classId: number): boolean {
        return vCurrent == classId
    }

    /**
     * True when the image AI is unsure (below confidence threshold or tied).
     */
    //% blockId=ailab_vision_unsure block="image AI is unsure"
    //% group="Image AI · Conditions & Results" weight=61
    export function isImageUnsure(): boolean {
        return vCurrent == 0
    }

    /**
     * True when the top image AI score is at least the given threshold (0 to 100).
     */
    //% blockId=ailab_vision_min block="image AI score >= %limit"
    //% limit.min=0 limit.max=100 limit.defl=80
    //% group="Image AI · Conditions & Results" weight=60
    export function imageScoreAtLeast(limit: number): boolean {
        return vCurrent >= 0 && vPercent >= limit
    }

    /**
     * True when the same non-unsure image class was received at least N times in a row.
     */
    //% blockId=ailab_vision_stable block="same image class %times times in a row"
    //% times.min=1 times.max=10 times.defl=2
    //% group="Image AI · Conditions & Results" weight=59
    export function imageStable(times: number): boolean {
        return vCount > 0 && vCount >= times
    }

    /**
     * Image AI class number (1 to 12), or 0 if not received or unsure.
     */
    //% blockId=ailab_vision_class block="image AI class number"
    //% group="Image AI · Conditions & Results" weight=55
    export function imageClass(): number {
        return Math.max(0, vCurrent)
    }

    /**
     * Highest image AI class score from 0 to 100.
     */
    //% blockId=ailab_vision_score block="image AI top score (0–100)"
    //% group="Image AI · Conditions & Results" weight=54
    export function imageScore(): number {
        return vPercent
    }

    /**
     * Consecutive count of the same non-unsure image class.
     */
    //% blockId=ailab_vision_streak block="same image class streak"
    //% group="Image AI · Conditions & Results" weight=53
    export function imageStreak(): number {
        return vCount
    }
}
