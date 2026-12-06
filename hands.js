import { isPinching } from "./gestures.js";

const MEDIAPIPE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";
const HAND_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

async function loadDetector() {
  const { FilesetResolver, HandLandmarker } = await import(MEDIAPIPE_URL + "/vision_bundle.mjs");
  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_URL + "/wasm");

  return HandLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: HAND_MODEL_URL },
    runningMode: "VIDEO",
    numHands: 2,
  });
}

function drawPoints(canvas, context, hands) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  const aspectRatio = canvas.width / canvas.height;

  for (const hand of hands) {
    const pinching = isPinching(hand, aspectRatio);
    const radius = pinching ? 6 : 4;
    context.fillStyle = pinching ? "#ffd166" : "#56fcff";
    for (const point of hand) {
      const x = point.x * canvas.width;
      const y = point.y * canvas.height;
      context.beginPath();
      context.arc(x, y, radius, 0, 2 * Math.PI);
      context.fill();
    }
  }
}

export async function startHandTracking(video, canvas, onError) {
  const context = canvas.getContext("2d");
  const detector = await loadDetector();

  let frameId = video.requestVideoFrameCallback(analyzeFrame);

  function analyzeFrame(time) {
    try {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const result = detector.detectForVideo(video, time);
      drawPoints(canvas, context, result.landmarks);
      frameId = video.requestVideoFrameCallback(analyzeFrame);
    } catch (error) {
      console.error(error);
      onError();
    }
  }

  return function stopHandTracking() {
    video.cancelVideoFrameCallback(frameId);
    detector.close();
    context.clearRect(0, 0, canvas.width, canvas.height);
  };
}
