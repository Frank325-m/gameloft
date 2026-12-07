import { HandLandmarker, FilesetResolver } from './vendor/mediapipe/vision_bundle.mjs';

const WASM_PATH = new URL('./vendor/mediapipe/wasm', import.meta.url).href;
const MODEL_PATH = new URL('./vendor/models/hand_landmarker.task', import.meta.url).href;

export class HandTracker {
  constructor() {
    this.landmarker = null;
    this.stream = null;
    this.lastTs = 0;
    this.delegate = '';
  }

  get ready() {
    return !!this.landmarker;
  }

  async init(video, camera) {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: camera.width }, height: { ideal: camera.height } },
    });
    video.srcObject = this.stream;
    await video.play();
    await new Promise((resolve) => {
      if (video.readyState >= 2 && video.videoWidth) return resolve();
      video.addEventListener('loadeddata', resolve, { once: true });
    });

    const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
    const create = (delegate) =>
      HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_PATH, delegate },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    try {
      this.landmarker = await create('GPU');
      this.delegate = 'GPU';
    } catch (err) {
      console.warn('GPU delegate 不可用，回退 CPU', err);
      this.landmarker = await create('CPU');
      this.delegate = 'CPU';
    }
  }

  // 返回 21 个关键点（归一化坐标）或 null
  detect(video, nowMs) {
    if (!this.landmarker) return null;
    const ts = Math.max(nowMs, this.lastTs + 1);
    this.lastTs = ts;
    const res = this.landmarker.detectForVideo(video, ts);
    return res.landmarks && res.landmarks.length ? res.landmarks[0] : null;
  }
}
