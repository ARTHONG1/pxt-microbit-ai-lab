namespace aiLab {
    export enum AISensor {
        //% block="light"
        Light = 0,
        //% block="sound"
        Sound = 1,
        //% block="tilt (X,Y,Z)"
        Tilt = 2,
        //% block="motion (shake/tap)"
        Motion = 3,
        //% block="temperature"
        Temperature = 4,
        //% block="compass"
        Compass = 5,
        //% block="magnet"
        Magnet = 6
    }

    const MAX_CLASSES = 6
    const MAX_SAMPLES_PER_CLASS = 12

    let activeSensor = -1
    let activeDim = 0
    let sampleClasses: number[] = []
    let sampleVectors: number[][] = []
    let classCounts: number[] = [0, 0, 0, 0, 0, 0]

    let sensorPrimed = false
    let sPrediction = -2
    let sPrevious = -2
    let sStreak = 0
    let sTopScore = 0
    let sMinDistSq = 0
    let sWeights: number[] = [0, 0, 0, 0, 0, 0]
    let sWeightSum = 0

    function mean(a: number[]): number {
        let s = 0
        for (let i = 0; i < a.length; i++) s += a[i]
        return s / a.length
    }

    function pushMotion(a: number[], q: number[]): void {
        let avg = mean(a)
        let hi = a[0]
        let lo = hi
        let delta = 0
        let variance = 0
        for (let i = 0; i < a.length; i++) {
            hi = Math.max(hi, a[i])
            lo = Math.min(lo, a[i])
            if (i > 0) delta += Math.abs(a[i] - a[i - 1])
            variance += (a[i] - avg) * (a[i] - avg)
        }
        q.push((hi - lo) / 2048)
        q.push(delta / (a.length - 1) / 1024)
        q.push(Math.sqrt(variance / a.length) / 1024)
    }

    function pushDirection(a: number[], q: number[]): void {
        let s = 0
        let c = 0
        for (let i = 0; i < a.length; i++) {
            let rad = a[i] * 3.141592653589793 / 180
            s += Math.sin(rad)
            c += Math.cos(rad)
        }
        q.push(s * 0.5 / a.length)
        q.push(c * 0.5 / a.length)
    }

    function captureFeatures(sensor: AISensor): number[] {
        if (!sensorPrimed) {
            if (sensor == AISensor.Light) input.lightLevel()
            if (sensor == AISensor.Compass || sensor == AISensor.Magnet) input.compassHeading()
            basic.pause(100)
            sensorPrimed = true
        }
        let v0: number[] = []
        let v1: number[] = []
        let v2: number[] = []
        for (let f = 0; f < 10; f++) {
            let start = input.runningTime()
            if (sensor == AISensor.Light) v0.push(input.lightLevel())
            else if (sensor == AISensor.Sound) v0.push(input.soundLevel())
            else if (sensor == AISensor.Temperature) v0.push(input.temperature())
            else if (sensor == AISensor.Compass) v0.push(input.compassHeading())
            else if (sensor == AISensor.Magnet) v0.push(input.magneticForce(Dimension.Strength))
            else {
                v0.push(input.acceleration(Dimension.X))
                v1.push(input.acceleration(Dimension.Y))
                v2.push(input.acceleration(Dimension.Z))
            }
            basic.pause(Math.max(1, 100 - (input.runningTime() - start)))
        }
        let q: number[] = []
        if (sensor == AISensor.Light || sensor == AISensor.Sound) {
            q.push(mean(v0) / 255)
        } else if (sensor == AISensor.Temperature) {
            q.push(mean(v0) / 30)
        } else if (sensor == AISensor.Magnet) {
            q.push(mean(v0) / 200)
        } else if (sensor == AISensor.Compass) {
            pushDirection(v0, q)
        } else if (sensor == AISensor.Tilt) {
            q.push(mean(v0) / 2048)
            q.push(mean(v1) / 2048)
            q.push(mean(v2) / 2048)
        } else {
            pushMotion(v0, q)
            pushMotion(v1, q)
            pushMotion(v2, q)
        }
        return q
    }

    function resetState(): void {
        sPrediction = -2
        sPrevious = -2
        sStreak = 0
        sTopScore = 0
        sMinDistSq = 0
        sWeightSum = 0
        for (let i = 0; i < MAX_CLASSES; i++) sWeights[i] = 0
    }

    function addVector(sensorTag: number, classId: number, vec: number[]): void {
        if (classId < 1 || classId > MAX_CLASSES || classId != Math.floor(classId)) return
        if (activeSensor != sensorTag || activeDim != vec.length) {
            clearSensorAI()
            activeSensor = sensorTag
            activeDim = vec.length
        }
        let idx = classId - 1
        if (classCounts[idx] >= MAX_SAMPLES_PER_CLASS) return
        sampleClasses.push(idx)
        sampleVectors.push(vec)
        classCounts[idx] += 1
        resetState()
    }

    function classifyVector(q: number[]): void {
        if (activeDim == 0 || q.length != activeDim) {
            sPrevious = sPrediction
            sPrediction = -1
            sStreak = 0
            sTopScore = 0
            sWeightSum = 0
            return
        }
        let activeClasses = 0
        let k = 3
        for (let g = 0; g < MAX_CLASSES; g++) {
            if (classCounts[g] > 0) {
                activeClasses += 1
                k = Math.min(k, classCounts[g])
            }
        }
        if (activeClasses < 2) {
            sPrevious = sPrediction
            sPrediction = -1
            sStreak = 0
            sTopScore = 0
            sWeightSum = 0
            return
        }

        let best = -1
        let first = 0
        let second = 0
        let sum = 0
        let minAll = 1e12

        for (let g = 0; g < MAX_CLASSES; g++) {
            if (classCounts[g] == 0) {
                sWeights[g] = 0
                continue
            }
            let nearest = [1e12, 1e12, 1e12]
            for (let s = 0; s < sampleVectors.length; s++) {
                if (sampleClasses[s] != g) continue
                let v = sampleVectors[s]
                let d = 0
                for (let j = 0; j < q.length; j++) {
                    let gap = q[j] - v[j]
                    d += gap * gap
                }
                if (d < minAll) minAll = d
                for (let n = 0; n < k; n++) {
                    if (d < nearest[n]) {
                        let old = nearest[n]
                        nearest[n] = d
                        d = old
                    }
                }
            }
            let total = 0
            for (let n = 0; n < k; n++) total += nearest[n]
            let w = 1 / (0.0004 + total / k)
            sWeights[g] = w
            sum += w
            if (w > first) {
                second = first
                first = w
                best = g
            } else if (w > second) {
                second = w
            }
        }

        sPrevious = sPrediction
        sWeightSum = sum
        sMinDistSq = minAll
        sTopScore = Math.round(100 * first / sum)
        if (first - second < 0.02 * sum) {
            sStreak = 0
            sPrediction = -1
            return
        }
        sStreak = sPrevious == best ? sStreak + 1 : 1
        sPrediction = best
    }

    /**
     * Record a 1-second sensor example directly on the micro:bit for a class (1 to 6).
     */
    //% blockId=ailab_record_sensor block="record 1s %sensor example for class %classId"
    //% classId.min=1 classId.max=6 classId.defl=1
    //% group="On-Board Sensor AI" weight=99
    export function recordSensorExample(sensor: AISensor, classId: number): void {
        let vec = captureFeatures(sensor)
        addVector(sensor, classId, vec)
    }

    /**
     * Add a single numeric example (0–255 scale) for a class (1 to 6).
     */
    //% blockId=ailab_teach_number block="add number example %value for class %classId"
    //% classId.min=1 classId.max=6 classId.defl=1
    //% group="On-Board Sensor AI" weight=98
    export function teachNumber(value: number, classId: number): void {
        addVector(99, classId, [value / 255])
    }

    /**
     * Classify a 1-second reading from the selected sensor using the on-board KNN model.
     */
    //% blockId=ailab_classify_sensor block="classify %sensor for 1s"
    //% group="On-Board Sensor AI" weight=97
    export function classifySensor(sensor: AISensor): void {
        let vec = captureFeatures(sensor)
        classifyVector(vec)
    }

    /**
     * Classify a single numeric value using examples added with "add number example".
     */
    //% blockId=ailab_classify_number block="classify number %value"
    //% group="On-Board Sensor AI" weight=96
    export function classifyNumber(value: number): void {
        classifyVector([value / 255])
    }

    /**
     * Remove all on-board sensor AI examples and reset prediction state.
     */
    //% blockId=ailab_clear_sensor block="clear on-board AI examples"
    //% group="On-Board Sensor AI" weight=95
    export function clearSensorAI(): void {
        activeSensor = -1
        activeDim = 0
        sampleClasses = []
        sampleVectors = []
        for (let i = 0; i < MAX_CLASSES; i++) classCounts[i] = 0
        resetState()
    }

    /**
     * True when the on-board AI predicted the given class number (1 to 6).
     */
    //% blockId=ailab_sensor_is block="sensor AI result is class %classId"
    //% classId.min=1 classId.max=6 classId.defl=1
    //% group="On-Board Sensor AI" weight=90
    export function isSensorClass(classId: number): boolean {
        return sPrediction >= 0 && sPrediction + 1 == classId
    }

    /**
     * True when the top two classes are within 2 percentage points (unsure).
     */
    //% blockId=ailab_sensor_unsure block="sensor AI is unsure"
    //% group="On-Board Sensor AI" weight=89
    export function isSensorUnsure(): boolean {
        return sPrediction == -1
    }

    /**
     * True when the latest reading is far from every learned example (anomaly detection).
     */
    //% blockId=ailab_sensor_anomaly block="sensor input is unusual (distance >= %limit)"
    //% limit.min=5 limit.max=100 limit.defl=40
    //% group="On-Board Sensor AI" weight=88
    export function isSensorAnomaly(limit: number): boolean {
        return sPrediction != -2 && sensorDistance() >= limit
    }

    /**
     * True when the on-board AI result changed from the previous classification.
     */
    //% blockId=ailab_sensor_changed block="sensor AI result changed"
    //% group="On-Board Sensor AI" weight=87
    export function sensorChanged(): boolean {
        return sPrevious != -2 && sPrevious != sPrediction
    }

    /**
     * True when the same non-unsure class was predicted at least N times in a row.
     */
    //% blockId=ailab_sensor_stable block="sensor AI same class %times times in a row"
    //% times.min=1 times.max=10 times.defl=2
    //% group="On-Board Sensor AI" weight=86
    export function sensorStable(times: number): boolean {
        return sStreak > 0 && sStreak >= times
    }

    /**
     * Predicted class number (1 to 6), or 0 when not classified or unsure.
     */
    //% blockId=ailab_sensor_result block="sensor AI class number"
    //% group="On-Board Sensor AI" weight=82
    export function sensorResult(): number {
        return sPrediction < 0 ? 0 : sPrediction + 1
    }

    /**
     * Similarity score of the top class from 0 to 100 (not accuracy).
     */
    //% blockId=ailab_sensor_confidence block="sensor AI similarity (0–100)"
    //% group="On-Board Sensor AI" weight=81
    export function sensorConfidence(): number {
        return sTopScore
    }

    /**
     * Similarity share (0 to 100) for a specific class number (1 to 6).
     */
    //% blockId=ailab_sensor_share block="similarity to class %classId (0–100)"
    //% classId.min=1 classId.max=6 classId.defl=1
    //% group="On-Board Sensor AI" weight=80
    export function sensorClassShare(classId: number): number {
        if (sWeightSum == 0 || classId < 1 || classId > MAX_CLASSES || classId != Math.floor(classId)) return 0
        return Math.round(100 * sWeights[classId - 1] / sWeightSum)
    }

    /**
     * Distance (0 to 100) from the nearest stored training example.
     */
    //% blockId=ailab_sensor_distance block="distance to nearest example (0–100)"
    //% group="On-Board Sensor AI" weight=79
    export function sensorDistance(): number {
        if (sPrediction == -2) return 0
        return Math.min(100, Math.round(Math.sqrt(sMinDistSq) * 100))
    }

    /**
     * Total number of sensor examples stored on the micro:bit.
     */
    //% blockId=ailab_sensor_examples block="stored sensor examples"
    //% group="On-Board Sensor AI" weight=78
    export function sensorExampleCount(): number {
        return sampleVectors.length
    }
}
