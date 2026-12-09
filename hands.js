import { getPinchRatio, isPinching } from "./gestures.js";

const MEDIAPIPE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";
const HAND_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const NOTE_COUNT = 8;
const NOTE_MARGIN = 0.02;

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

    const ratio = getPinchRatio(points, canvas.width / canvas.height);
    const x = (points[0].x + points[9].x) / 2 * canvas.width;
    const y = (points[0].y + points[9].y) / 2 * canvas.height;
    const fontSize = Math.max(16, canvas.width * 0.035);
    context.save();
    context.translate(x, y);
    // Compense le miroir CSS pour garder le texte lisible sur la paume.
    context.scale(-1, 1);
    context.font = `bold ${fontSize}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const label = ratio === undefined ? "—" : ratio.toFixed(2).replace(".", ",");
    const labelWidth = context.measureText(label).width + 12;
    context.fillStyle = "rgb(0 0 0 / 70%)";
    context.fillRect(-labelWidth / 2, -fontSize * 0.7, labelWidth, fontSize * 1.4);
    context.fillStyle = "white";
    context.fillText(label, 0, 0);
    context.restore();
  }
}

// Mesure de position séparée de la boucle, comme dans TP_Gestes.
function noteFromHeight(points, previousNote) {
  const height = 1 - (points[0].y + points[9].y) / 2;

  if (previousNote !== undefined) {
    // Conserve la note tant que la paume reste dans sa bande élargie.
    const lowerLimit = previousNote / NOTE_COUNT - NOTE_MARGIN;
    const upperLimit = (previousNote + 1) / NOTE_COUNT + NOTE_MARGIN;
    if (height >= lowerLimit && height <= upperLimit) return previousNote;
  }

  const band = Math.floor(height * NOTE_COUNT);
  return Math.max(0, Math.min(NOTE_COUNT - 1, band));
}

export async function startHandTracking(video, canvas, onPinch, onError, onFps) {
  const context = canvas.getContext("2d");
  const detector = await loadDetector();
  const pinchingBySide = { Left: false, Right: false };
  const noteBySide = { Left: undefined, Right: undefined };

  let fpsStart = performance.now();
  let frameCount = 0;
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
        pinching: isPinching(points, aspectRatio, pinchingBySide[result.handednesses[index]?.[0]?.categoryName]),
      }));

      // Le détecteur reçoit la vidéo brute ; le miroir est seulement visuel (CSS).
      for (const side of ["Left", "Right"]) {
        const hand = hands.find((hand) => hand.side === side);
        pinchingBySide[side] = !document.hidden && Boolean(hand?.pinching);
        noteBySide[side] = hand ? noteFromHeight(hand.points, noteBySide[side]) : undefined;
        onPinch(side, pinchingBySide[side], noteBySide[side]);
      }
      drawPoints(canvas, context, hands);

      frameCount += 1;
      const elapsed = time - fpsStart;
      if (elapsed >= 1000) {
        onFps(Math.round(frameCount * 1000 / elapsed));
        fpsStart = time;
        frameCount = 0;
      }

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
