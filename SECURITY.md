# Security & Privacy Policy

## Privacy by Design (Classroom-Safe)

`pxt-microbit-ai-lab` is designed for K–12 classrooms and students:

- **No camera images, video frames, or audio recordings** are ever sent to the micro:bit or uploaded to any third-party server by this extension or its companion web app.
- **Numeric-only USB Serial & EventBus bridge**: Only validated compact integers cross the boundary between the browser and the micro:bit:
  - `V1:<n>` (`1..1313`) — Image AI class index (0–12) and confidence score (0–100)
  - `H1:<n>` (`1..28225`) — Hand landmark finger bitmask, pinch flag, and quantized index fingertip `(x, y)`
  - `H2:<n>` (`1..3087`) — Custom trained hand class (0–6), thumb-index spread (0–100), and relative hand size (0–100)
  - `A1:<n>` (`1..1313`) — Real-time sound AI class index (0–12) and score/level (0–100); zero audio recordings ever leave the browser
- **Strict input validation**: Every incoming serial line is verified against exact prefix, integer format, and upper/lower bounds before updating internal state or raising events. Malformed lines are silently discarded.
- **Bounded memory**: On-board sensor learning caps classes (`<= 6`) and samples per class (`<= 12`) to prevent out-of-memory conditions on micro:bit V2.

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 2.x     | Yes       |
| 1.x     | Yes       |

## Reporting a Vulnerability

If you discover a security or safety issue, please do **not** open a public issue with exploit details.
Use GitHub's **Private Vulnerability Reporting** (Security → Advisories → Report a vulnerability) on this repository.
