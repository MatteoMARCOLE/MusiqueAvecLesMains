import { NOTES, startAudio, setPlaying, setNote, stopAllSounds } from "./audio.js";
import { startHandTracking } from "./hands.js";

const cameraButton = document.querySelector("#camera-button");
const cameraPreview = document.querySelector("#camera-preview");
const cameraStatus = document.querySelector("#camera-status");
const fpsCounter = document.querySelector("#fps-counter");

const handOverlay = document.querySelector("#hand-overlay");
let stopHandTracking;
const handStatus = {
  Left: document.querySelector("#left-frequency"),
  Right: document.querySelector("#right-frequency"),
};

const noteIndicators = {};
for (const [side, selector] of [["Left", "#left-notes"], ["Right", "#right-notes"]]) {
  const list = document.querySelector(selector);
  noteIndicators[side] = NOTES.map((note) => {
    const indicator = document.createElement("li");
    indicator.textContent = note.nom;
    indicator.title = `${note.freq / (side === "Left" ? 2 : 1)} Hz`;
    return indicator;
  });
  list.append(...[...noteIndicators[side]].reverse());
}

function highlightNote(side, noteIndex) {
  noteIndicators[side].forEach((indicator, index) => {
    const playing = index === noteIndex;
    indicator.classList.toggle("is-playing", playing);
    if (playing) indicator.setAttribute("aria-current", "true");
    else indicator.removeAttribute("aria-current");
  });
}

function resetHandStatus() {
  handStatus.Left.textContent = "Silence";
  handStatus.Right.textContent = "Silence";
  highlightNote("Left", undefined);
  highlightNote("Right", undefined);
}

function stopCamera() {
  stopAllSounds();
  resetHandStatus();
  stopHandTracking?.();
  stopHandTracking = undefined;
  cameraPreview.srcObject?.getTracks().forEach((track) => track.stop());
  cameraPreview.srcObject = null;
  cameraPreview.hidden = true;
  cameraButton.textContent = "Activer la caméra";
  cameraStatus.textContent = "Caméra à l’arrêt.";
  fpsCounter.textContent = "— images/s";
}

cameraButton.addEventListener("click", async () => {
  if (cameraPreview.srcObject) {
    stopCamera();
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    cameraStatus.textContent = "Ouvre la page sur localhost pour accéder à la caméra.";
    return;
  }

  cameraButton.disabled = true;
  let errorMessage = "Le navigateur n’a pas pu démarrer le son.";
  try {
    await startAudio();

    cameraStatus.textContent = "En attente de l’autorisation du navigateur…";
    errorMessage = "Caméra indisponible. Vérifie qu’elle est connectée, puis réessaie.";
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    cameraPreview.srcObject = stream;
    await cameraPreview.play();
    cameraPreview.hidden = false;
    cameraStatus.textContent = "Chargement de MediaPipe…";
    errorMessage = "MediaPipe n’a pas pu se charger. Vérifie ta connexion, puis réessaie.";
    stopHandTracking = await startHandTracking(cameraPreview, handOverlay, (side, playing, noteIndex) => {
      const frequency = setNote(side, noteIndex);
      setPlaying(side, playing);
      highlightNote(side, playing && frequency !== undefined ? noteIndex : undefined);
      const text = playing && frequency !== undefined ? `${frequency} Hz` : "Silence";
      if (handStatus[side].textContent !== text) handStatus[side].textContent = text;
    }, () => {
      stopCamera();
      cameraStatus.textContent = "Le suivi s’est arrêté. Réactive la caméra pour réessayer.";
    }, (fps) => {
      fpsCounter.textContent = fps + " images/s";
    });
    const [videoTrack] = stream.getVideoTracks();
    if (videoTrack.readyState === "ended") {
      stopCamera();
      return;
    }
    videoTrack.addEventListener("ended", () => {
      if (cameraPreview.srcObject === stream) stopCamera();
    });
    cameraButton.textContent = "Arrêter la caméra";
    cameraStatus.textContent = "Caméra activée.";
  } catch (error) {
    stopCamera();
    cameraStatus.textContent = error.name === "NotAllowedError"
      ? "Autorise la caméra dans le navigateur, puis réessaie."
      : errorMessage;
  } finally {
    cameraButton.disabled = false;
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopAllSounds();
    resetHandStatus();
  }
});
