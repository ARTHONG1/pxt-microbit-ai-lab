namespace aiLab {
    export enum HandGesture {
        //% block="no hand"
        None = 0,
        //% block="open palm"
        OpenPalm = 1,
        //% block="fist"
        Fist = 2,
        //% block="victory (V)"
        Victory = 3,
        //% block="pointing"
        Pointing = 4,
        //% block="pinch"
        Pinch = 5,
        //% block="other"
        Other = 6
    }

    export enum Finger {
        //% block="thumb"
        Thumb = 0,
        //% block="index"
        Index = 1,
        //% block="middle"
        Middle = 2,
        //% block="ring"
        Ring = 3,
        //% block="pinky"
        Pinky = 4
    }

    let hGesture = -1
    let hMask = 0
    let hGridX = 0
    let hGridY = 0
    let hStreak = 0

    let hCustom = -1
    let hSpread = 0
    let hSize = 0

    //% blockHidden=true
    export function _acceptHand1(n: number): void {
        if (n < 1 || n > 1 + 64 * 21 * 21 || n % 1 != 0) return
        let data = n == 1 ? 0 : n - 2
        hMask = data & 31
        let position = Math.idiv(data, 64)
        hGridX = position % 21
        hGridY = Math.idiv(position, 21)
        let next = 6
        if (n == 1) next = 0
        else if ((data & 32) != 0) next = 5
        else if (hMask == 31) next = 1
        else if (hMask == 0) next = 2
        else if (hMask == 6) next = 3
        else if (hMask == 2) next = 4

        hStreak = next == 0 ? 0 : next == hGesture ? hStreak + 1 : 1
        if (next != hGesture) {
            hGesture = next
            control.raiseEvent(32112, next + 1)
            control.raiseEvent(32113, 1)
        }
        control.raiseEvent(32114, 1)
    }

    // H2: 1 + customClass(0..6) + 7 * (spread(0..20) + 21 * size(0..20)), max 3087.
    //% blockHidden=true
    export function _acceptHand2(n: number): void {
        if (n < 1 || n > 3087 || n % 1 != 0) return
        let data = n - 1
        let nextCustom = data % 7
        let rest = Math.idiv(data, 7)
        hSpread = rest % 21
        hSize = Math.idiv(rest, 21)
        if (nextCustom != hCustom) {
            hCustom = nextCustom
            control.raiseEvent(32116, nextCustom + 1)
        }
    }

    /**
     * Run code when the recognized hand gesture changes to the selected shape.
     */
    //% blockId=ailab_hand_on block="on hand gesture %gesture"
    //% group="Hand AI · Events" weight=95
    export function onHandGesture(gesture: HandGesture, handler: () => void): void {
        startBridge()
        control.onEvent(32112, gesture + 1, handler)
    }

    /**
     * Run code when a custom trained hand gesture (class 1 to 6, or 0 for unsure) is detected.
     */
    //% blockId=ailab_hand_custom_on block="on custom hand class %classId"
    //% classId.min=0 classId.max=6 classId.defl=1
    //% group="Hand AI · Events" weight=94
    export function onCustomHandClass(classId: number, handler: () => void): void {
        if (classId < 0 || classId > 6 || classId != Math.floor(classId)) return
        startBridge()
        control.onEvent(32116, classId + 1, handler)
    }

    /**
     * Run code whenever the hand gesture changes (including the first reading).
     */
    //% blockId=ailab_hand_change block="on hand gesture changed"
    //% group="Hand AI · Events" weight=93
    export function onHandChanged(handler: () => void): void {
        startBridge()
        control.onEvent(32113, 1, handler)
    }

    /**
     * Run code on every incoming hand tracking update from the browser.
     */
    //% blockId=ailab_hand_frame block="on every hand update"
    //% group="Hand AI · Events" weight=92
    export function onHandFrame(handler: () => void): void {
        startBridge()
        control.onEvent(32114, 1, handler)
    }

    /**
     * True when the current hand gesture matches the selected shape.
     */
    //% blockId=ailab_hand_is block="hand gesture is %gesture"
    //% group="Hand AI · Gestures & Fingers" weight=88
    export function isHandGesture(gesture: HandGesture): boolean {
        return hGesture == gesture
    }

    /**
     * True when the chosen finger is currently extended.
     */
    //% blockId=ailab_finger_up block="%finger finger is up"
    //% group="Hand AI · Gestures & Fingers" weight=87
    export function isFingerUp(finger: Finger): boolean {
        return (hMask & (1 << finger)) != 0
    }

    /**
     * Number of extended fingers (0 to 5).
     */
    //% blockId=ailab_finger_count block="extended finger count"
    //% group="Hand AI · Gestures & Fingers" weight=86
    export function fingerCount(): number {
        let total = 0
        for (let i = 0; i < 5; i++) {
            if ((hMask & (1 << i)) != 0) total += 1
        }
        return total
    }

    /**
     * True when the same hand gesture has been received at least N times in a row.
     */
    //% blockId=ailab_hand_stable block="same hand gesture %times times in a row"
    //% times.min=1 times.max=10 times.defl=3
    //% group="Hand AI · Gestures & Fingers" weight=85
    export function handStable(times: number): boolean {
        return hStreak > 0 && hStreak >= times
    }

    /**
     * Current custom trained hand class number (1 to 6), or 0 if none/unsure.
     */
    //% blockId=ailab_hand_custom_id block="custom hand class number"
    //% group="Hand AI · Gestures & Fingers" weight=84
    export function customHandClass(): number {
        return Math.max(0, hCustom)
    }

    /**
     * Index fingertip horizontal position from 0 (left) to 100 (right).
     */
    //% blockId=ailab_hand_x block="index fingertip X (0–100)"
    //% group="Hand AI · Position & Distance" weight=79
    export function indexX(): number {
        return hGridX * 5
    }

    /**
     * Index fingertip vertical position from 0 (top) to 100 (bottom).
     */
    //% blockId=ailab_hand_y block="index fingertip Y (0–100)"
    //% group="Hand AI · Position & Distance" weight=78
    export function indexY(): number {
        return hGridY * 5
    }

    /**
     * Index fingertip mapped to micro:bit LED column x (0 to 4).
     */
    //% blockId=ailab_hand_col block="index fingertip LED column x (0–4)"
    //% group="Hand AI · Position & Distance" weight=77
    export function indexColumn(): number {
        return Math.round(hGridX / 5)
    }

    /**
     * Index fingertip mapped to micro:bit LED row y (0 to 4).
     */
    //% blockId=ailab_hand_row block="index fingertip LED row y (0–4)"
    //% group="Hand AI · Position & Distance" weight=76
    export function indexRow(): number {
        return Math.round(hGridY / 5)
    }

    /**
     * Thumb-to-index fingertip distance from 0 (pinched) to 100 (wide open).
     */
    //% blockId=ailab_hand_spread block="thumb–index spread (0–100)"
    //% group="Hand AI · Position & Distance" weight=75
    export function pinchSpread(): number {
        return hSpread * 5
    }

    /**
     * Apparent hand size in the camera frame from 0 (far) to 100 (close).
     */
    //% blockId=ailab_hand_size block="hand size / closeness (0–100)"
    //% group="Hand AI · Position & Distance" weight=74
    export function handSize(): number {
        return hSize * 5
    }
}
