/**
 * micro:bit AI Lab v2.0 — All-in-one AI extension for micro:bit V2.
 * Combines on-board sensor ML with numeric-only browser AI bridges for
 * 21-point hand tracking (H1/H2), real-time sound AI (A1), and image AI (V1).
 */
//% block="AI Lab" color="#6935CC" weight=115 icon="\uf0eb"
//% groups=['On-Board Sensor AI', 'Hand AI · Events', 'Hand AI · Gestures & Fingers', 'Hand AI · Position & Distance', 'Sound AI · Events', 'Sound AI · Conditions & Results', 'Image AI · Events', 'Image AI · Conditions & Results', 'AI Utilities']
namespace aiLab {
    let bridgeStarted = false
    let lastPacketTime = 0

    /**
     * Start listening for numeric AI packets from the browser over USB Serial (115200 baud)
     * and the MakeCode simulator event bus. Called automatically by AI event blocks.
     */
    //% blockId=ailab_start_bridge block="start browser AI bridge"
    //% group="AI Utilities" weight=30
    export function startBridge(): void {
        if (bridgeStarted) return
        bridgeStarted = true

        control.onEvent(32011, 0, function () {
            lastPacketTime = input.runningTime()
            _acceptVision(control.eventValue())
        })
        control.onEvent(32111, 0, function () {
            lastPacketTime = input.runningTime()
            _acceptHand1(control.eventValue())
        })
        control.onEvent(32115, 0, function () {
            lastPacketTime = input.runningTime()
            _acceptHand2(control.eventValue())
        })
        control.onEvent(32211, 0, function () {
            lastPacketTime = input.runningTime()
            _acceptSound(control.eventValue())
        })

        serial.redirectToUSB()
        serial.setBaudRate(BaudRate.BaudRate115200)
        serial.onDataReceived("\n", function () {
            let line = serial.readUntil("\n")
            if (line.length < 4) return
            let prefix = line.substr(0, 3)
            let n = parseInt(line.substr(3))
            if (line != prefix + n) return
            lastPacketTime = input.runningTime()
            if (prefix == "V1:") {
                _acceptVision(n)
            } else if (prefix == "H1:") {
                _acceptHand1(n)
            } else if (prefix == "H2:") {
                _acceptHand2(n)
            } else if (prefix == "A1:") {
                _acceptSound(n)
            }
        })
    }

    /**
     * True when any browser AI packet arrived within the last 2 seconds.
     */
    //% blockId=ailab_connected block="browser AI signal active"
    //% group="AI Utilities" weight=29
    export function isBridgeActive(): boolean {
        return lastPacketTime > 0 && input.runningTime() - lastPacketTime < 2000
    }

    /**
     * Map a 0–100 AI percentage (position, spread, size, score, sound level)
     * to any output range such as servo angles (0–180) or tones (220–880 Hz).
     */
    //% blockId=ailab_scale block="map 0–100 value %value to %outMin .. %outMax"
    //% value.min=0 value.max=100 value.defl=50 outMin.defl=0 outMax.defl=180
    //% group="AI Utilities" weight=28
    export function scalePercent(value: number, outMin: number, outMax: number): number {
        let v = Math.max(0, Math.min(100, value))
        return Math.round(outMin + (outMax - outMin) * v / 100)
    }

    /**
     * Smooth jittery sensor or AI values (higher smoothness = slower, steadier motion).
     */
    //% blockId=ailab_smooth block="smooth from %previous toward %target (strength %strength)"
    //% strength.min=1 strength.max=9 strength.defl=5
    //% group="AI Utilities" weight=27
    export function smoothValue(previous: number, target: number, strength: number): number {
        let s = Math.max(1, Math.min(9, Math.round(strength)))
        return Math.round((previous * s + target * (10 - s)) / 10)
    }
}
