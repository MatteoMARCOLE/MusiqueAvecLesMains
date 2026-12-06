import { startHandTracking } from "./hands.js";

const cameraButton = document.querySelector("#camera-button");
const cameraPreview = document.querySelector("#camera-preview");
const cameraStatus = document.querySelector("#camera-status");

const handOverlay = document.querySelector("#hand-overlay");
let stopHandTracking;

function stopCamera() {
  stopHandTracking?.();
  stopHandTracking = undefined;
  cameraPreview.srcObject?.getTracks().forEach((track) => track.stop());
  cameraPreview.srcObject = null;
  cameraPreview.hidden = true;
  cameraButton.textContent = "Activer la caméra";
  cameraStatus.textContent = "Caméra à l’arrêt.";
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
  cameraStatus.textContent = "En attente de l’autorisation du navigateur…";

  let errorMessage = "Caméra indisponible. Vérifie qu’elle est connectée, puis réessaie.";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    cameraPreview.srcObject = stream;
    await cameraPreview.play();
    cameraPreview.hidden = false;
    cameraStatus.textContent = "Chargement de MediaPipe…";
    errorMessage = "MediaPipe n’a pas pu se charger. Vérifie ta connexion, puis réessaie.";
    stopHandTracking = await startHandTracking(cameraPreview, handOverlay, () => {
      stopCamera();
      cameraStatus.textContent = "Le suivi s’est arrêté. Réactive la caméra pour réessayer.";
    });
    cameraButton.textContent = "Arrêter la caméra";
    cameraStatus.textContent = "Place tes mains devant la caméra.";
  } catch (error) {
    stopCamera();
    cameraStatus.textContent = error.name === "NotAllowedError"
      ? "Autorise la caméra dans le navigateur, puis réessaie."
      : errorMessage;
  } finally {
    cameraButton.disabled = false;
  }
});
