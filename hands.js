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
  for (const { points, pinching, side } of hands) {
    const radius = pinching ? 6 : 4;
    context.fillStyle = pinching ? (side === "Left" ? "#469dff" : "#ff5252") : "#5aeb91";
    for (const point of points) {
      const x = point.x * canvas.width;
      const y = point.y * canvas.height;
      context.beginPath();
      context.arc(x, y, radius, 0, 2 * Math.PI);
      context.fill();
    }
  }
}

// Mesure de position séparée de la boucle, comme dans TP_Gestes.
function noteFromHeight(points) {
  const height = (points[0].y + points[9].y) / 2;
  const band = Math.floor((1 - height) * 8);
  return Math.max(0, Math.min(7, band));
}

export async function startHandTracking(video, canvas, onPinch, onError) {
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
      const aspectRatio = canvas.width / canvas.height;
      const hands = result.landmarks.map((points, index) => ({
        side: result.handednesses[index]?.[0]?.categoryName,
        points,
        pinching: isPinching(points, aspectRatio),
      }));

      // Le détecteur reçoit la vidéo brute ; le miroir est seulement visuel (CSS).
      for (const side of ["Left", "Right"]) {
        const hand = hands.find((hand) => hand.side === side);
        const noteIndex = hand ? noteFromHeight(hand.points) : undefined;
        onPinch(side, !document.hidden && Boolean(hand?.pinching), noteIndex);
      }
      drawPoints(canvas, context, hands);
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
