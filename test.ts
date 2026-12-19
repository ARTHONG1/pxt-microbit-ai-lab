// Compilation and API smoke test for pxt-microbit-ai-lab
aiLab.startBridge()

// On-board sensor AI
aiLab.clearSensorAI()
aiLab.teachNumber(20, 1)
aiLab.teachNumber(220, 2)
aiLab.classifyNumber(25)
if (aiLab.isSensorClass(1) && aiLab.sensorStable(1)) {
    basic.showNumber(aiLab.sensorResult())
}
if (aiLab.isSensorUnsure() || aiLab.isSensorAnomaly(40) || aiLab.sensorChanged()) {
    basic.showNumber(aiLab.sensorConfidence())
    basic.showNumber(aiLab.sensorClassShare(1))
    basic.showNumber(aiLab.sensorDistance())
    basic.showNumber(aiLab.sensorExampleCount())
}

input.onButtonPressed(Button.A, function () {
    aiLab.recordSensorExample(aiLab.AISensor.Light, 1)
})
input.onButtonPressed(Button.B, function () {
    aiLab.classifySensor(aiLab.AISensor.Light)
})

// Hand AI (H1 + H2)
aiLab.onHandGesture(aiLab.HandGesture.OpenPalm, function () {
    basic.showIcon(IconNames.Heart)
})
aiLab.onCustomHandClass(1, function () {
    basic.showNumber(aiLab.customHandClass())
})
aiLab.onHandChanged(function () {
    if (aiLab.isHandGesture(aiLab.HandGesture.Victory) && aiLab.isFingerUp(aiLab.Finger.Index)) {
        basic.showNumber(aiLab.fingerCount())
    }
})
aiLab.onHandFrame(function () {
    if (aiLab.handStable(2)) {
        led.plot(aiLab.indexColumn(), aiLab.indexRow())
    }
    let _x = aiLab.indexX()
    let _y = aiLab.indexY()
    let _s = aiLab.pinchSpread()
    let _z = aiLab.handSize()
})

// Image AI (V1)
aiLab.onImageClass(1, function () {
    basic.showIcon(IconNames.Yes)
})
aiLab.onImageChanged(function () {
    if (aiLab.isImageClass(1) && aiLab.imageScoreAtLeast(80) && aiLab.imageStable(2)) {
        basic.showNumber(aiLab.imageClass())
    }
    if (aiLab.isImageUnsure()) {
        basic.showNumber(aiLab.imageScore())
        basic.showNumber(aiLab.imageStreak())
    }
})
aiLab.onImageFrame(function () {
    let _c = aiLab.imageClass()
})

// Sound AI (A1) & Universal AI Utilities
aiLab.onSoundType(aiLab.SoundType.Clap, function () {
    basic.showIcon(IconNames.Heart)
})
aiLab.onSoundClass(2, function () {
    basic.showNumber(aiLab.soundClass())
})
aiLab.onSoundChanged(function () {
    if (aiLab.isSoundType(aiLab.SoundType.Voice) && aiLab.soundScoreAtLeast(70) && aiLab.soundStable(2)) {
        basic.showNumber(aiLab.soundScore())
    }
})
aiLab.onSoundFrame(function () {
    if (aiLab.isSoundClass(1) || aiLab.isBridgeActive()) {
        let _st = aiLab.soundStreak()
        let _hz = aiLab.scalePercent(aiLab.pinchSpread(), 220, 880)
        let _sm = aiLab.smoothValue(50, _hz, 5)
    }
})
