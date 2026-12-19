# micro:bit AI Lab (`pxt-microbit-ai-lab`)

[![MakeCode V2 CI](https://github.com/ARTHONG1/pxt-microbit-ai-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/ARTHONG1/pxt-microbit-ai-lab/actions/workflows/ci.yml)
![Target: micro:bit V2](https://img.shields.io/badge/micro%3Abit-V2-6935CC)
![Languages: EN / KO](https://img.shields.io/badge/MakeCode%20Blocks-EN%20%7C%20%ED%95%9C%EA%B5%AD%EC%96%B4-3bd8c6)
![License: MIT](https://img.shields.io/badge/license-MIT-a3e635)

**All-in-one AI extension for BBC micro:bit V2** — On-board sensor machine learning, real-time 21-point hand tracking, zero-download Web Audio FFT sound AI, Teachable Machine & instant local image AI, plus universal AI utility blocks in one MakeCode extension with full **English & Korean (`한국어`)** support.

[🌐 Project Page & 5 Classroom Recipes](https://arthong1.github.io/pxt-microbit-ai-lab/) · [🎹 Live Companion Web App (BEAT BAND AI)](https://beat-band-ai.pages.dev/#training) · [🔒 Security & Privacy](SECURITY.md)

---

## Why micro:bit AI Lab?

Students shouldn't have to choose between toy demos and complex code to experience real machine learning on physical hardware:

1. **On-Board Sensor AI (Standalone, No PC Needed)**
   - Record real 1-second sensor examples directly on micro:bit V2 (up to 6 classes across Light, Sound, Tilt, Motion, Temperature, Compass, Magnet) or single numeric values.
   - Runs fair k-NN classification, confidence scores, consecutive stability checks, and **anomaly detection** right on the board.
2. **Real-Time 21-Point Hand AI (Browser → USB Serial / Simulator)**
   - Connects seamlessly to the companion web app running Google MediaPipe Hand Landmarker in the browser.
   - Events & conditions for built-in gestures (`open palm`, `fist`, `victory`, `pointing`, `pinch`) **and custom trained hand gestures (classes 1–6)**, individual finger states, index fingertip `(x, y)` & LED `(0–4)` mapping, plus continuous **thumb–index spread (0–100)** and **hand closeness/size (0–100)** for air-instrument / Theremin projects.
3. **Real-Time Sound AI (`A1` — 0 KB Pure Web Audio FFT)**
   - Runs instantaneously on any school Chromebook with zero external ML download.
   - Detects built-in sounds (`clap`, `whistle`, `voice`, `quiet`) **or 2–6 custom student-trained sounds** using 18D spectral fingerprints. Zero audio is ever recorded or uploaded.
4. **Image & Teachable Machine AI (`V1`)**
   - Supports both **instant zero-download local training** in the companion web app AND standard Google Teachable Machine image models (`224×224`, 2–12 classes).
5. **Universal AI Utility Blocks**
   - `scalePercent` (map any 0–100 AI signal to servo angles 0–180 or musical frequencies 220–880 Hz), `smoothValue` (jitter-free exponential smoothing), and `isBridgeActive` (2s connection watchdog).
6. **Classroom-Safe Privacy by Design**
   - All camera, microphone & ML inference happens **100% locally in the browser**.
   - Only compact validated integers (`V1:`, `H1:`, `H2:`, `A1:`) ever cross USB serial (`115200 baud`). No images, videos, or audio are uploaded or sent to the micro:bit.

---

## Quick Start in MakeCode

1. Open [Microsoft MakeCode for micro:bit](https://makecode.microbit.org/) and start a new project.
2. Click **Extensions** (`확장`) in the toolbox.
3. Paste this repository URL:
   ```
   https://github.com/ARTHONG1/pxt-microbit-ai-lab
   ```
4. Click **AI Lab** (`인공지능`) in the purple toolbox category!

> **Tip**: Want an instant no-install classroom workspace with camera, virtual practice pads, and live simulator built in? Open the companion web app at **[https://beat-band-ai.pages.dev/#training](https://beat-band-ai.pages.dev/#training)**.

---

## Block Examples

### 1. On-Board Sensor AI (No Computer Required)
Press **A** to teach bright light (class 1), **B** to teach dark (class 2), and let the micro:bit classify continuously — even alerting you if an unusual anomaly appears:

```blocks
input.onButtonPressed(Button.A, function () {
    aiLab.recordSensorExample(aiLab.AISensor.Light, 1)
    basic.showNumber(1)
})
input.onButtonPressed(Button.B, function () {
    aiLab.recordSensorExample(aiLab.AISensor.Light, 2)
    basic.showNumber(2)
})
basic.forever(function () {
    if (aiLab.sensorExampleCount() >= 2) {
        aiLab.classifySensor(aiLab.AISensor.Light)
        if (aiLab.isSensorAnomaly(40)) {
            basic.showIcon(IconNames.Surprised)
        } else if (aiLab.isSensorClass(1)) {
            basic.showIcon(IconNames.Happy)
        } else if (aiLab.isSensorClass(2)) {
            basic.showIcon(IconNames.Asleep)
        }
    }
})
```

### 2. Air-Instrument & Theremin with Hand AI (`H1` + `H2`)
Play notes with gestures and map your index fingertip or thumb–index spread to LEDs and pitch:

```blocks
aiLab.onHandGesture(aiLab.HandGesture.OpenPalm, function () {
    music.play(music.tonePlayable(523, 125), music.PlaybackMode.InBackground)
    basic.showIcon(IconNames.Heart)
})
aiLab.onHandGesture(aiLab.HandGesture.Fist, function () {
    music.play(music.tonePlayable(262, 125), music.PlaybackMode.InBackground)
    basic.showIcon(IconNames.Square)
})
aiLab.onHandFrame(function () {
    if (aiLab.isFingerUp(aiLab.Finger.Index) && aiLab.fingerCount() == 1) {
        basic.clearScreen()
        led.plot(aiLab.indexColumn(), aiLab.indexRow())
    }
})
```

### 3. Teachable Machine Image AI (`V1`)
```blocks
aiLab.onImageClass(1, function () {
    if (aiLab.imageScoreAtLeast(80)) {
        basic.showIcon(IconNames.Yes)
    }
})
aiLab.onImageClass(0, function () {
    basic.showIcon(IconNames.Confused)
})
```

---

## Numeric Bridge Protocol (`115200 baud`, `\n`-terminated)

| Prefix | EventBus ID | Range | Payload |
| --- | --- | --- | --- |
| `V1:<n>` | `32011` | `1..1313` | `1 + classId * 101 + score` (`classId`: 0 = unsure, 1–12; `score`: 0–100) |
| `H1:<n>` | `32111` | `1..28225` | `1` = no hand; else `2 + fingerMask(0..31) + 32*pinch + 64*(x + 21*y)` (`x,y`: 0..20) |
| `H2:<n>` | `32115` | `1..3087` | `1 + customClass(0..6) + 7*(spread(0..20) + 21*size(0..20))` |
| `A1:<n>` | `32211` | `1..1313` | `1 + soundClass(0..12) * 101 + score` (`0` = quiet/unsure, `1` = clap, `2` = whistle, `3` = voice, or custom 1–6) |

---

## Creator

Created by **ARTHONG1** — Elementary Educator & Physical Computing / AI Education Builder.
- GitHub: [github.com/ARTHONG1](https://github.com/ARTHONG1)
- Companion Web App: [BEAT BAND AI](https://beat-band-ai.pages.dev/#training)

---

## License

MIT License — see [LICENSE.txt](LICENSE.txt).

#### Metadata (used for search, rendering)

* for PXT/microbit
<script src="https://makecode.com/gh-pages-embed.js"></script><script>makeCodeRender("{{ site.makecode.home_url }}", "{{ site.github.owner_name }}/{{ site.github.repository_name }}");</script>
