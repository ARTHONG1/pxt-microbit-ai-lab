/**
 * micro:bit AI Lab — All-in-one AI extension for micro:bit V2.
 * Combines on-board sensor machine learning with numeric-only browser AI bridges
 * for 21-point hand tracking (H1/H2) and Teachable Machine image models (V1).
 */
//% block="AI Lab" color="#6935CC" weight=115 icon="\uf0eb"
//% groups=['On-Board Sensor AI', 'Hand AI · Events', 'Hand AI · Gestures & Fingers', 'Hand AI · Position & Distance', 'Image AI · Events', 'Image AI · Conditions & Results']
namespace aiLab {
    let bridgeStarted = false

    /**
     * Start listening for numeric AI packets from the browser over USB Serial (115200 baud)
     * and the MakeCode simulator event bus. Called automatically by AI event blocks.
     */
    //% blockId=ailab_start_bridge block="start browser AI bridge"
    //% group="Hand AI · Events" weight=100
    export function startBridge(): void {
        if (bridgeStarted) return
        bridgeStarted = true

        control.onEvent(32011, 0, function () {
            _acceptVision(control.eventValue())
        })
        control.onEvent(32111, 0, function () {
            _acceptHand1(control.eventValue())
        })
        control.onEvent(32115, 0, function () {
            _acceptHand2(control.eventValue())
        })

        serial.redirectToUSB()
        serial.setBaudRate(BaudRate.BaudRate115200)
        serial.onDataReceived("\n", function () {
            let line = serial.readUntil("\n")
            if (line.length < 4) return
            let prefix = line.substr(0, 3)
            let n = parseInt(line.substr(3))
            if (line != prefix + n) return
            if (prefix == "V1:") {
                _acceptVision(n)
            } else if (prefix == "H1:") {
                _acceptHand1(n)
            } else if (prefix == "H2:") {
                _acceptHand2(n)
            }
        })
    }
}
