let audioContext;
let volume;
let playing = false;

export async function startAudio() {
  if (!audioContext) {
    audioContext = new AudioContext();

    const oscillator = audioContext.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.value = 440;

    volume = audioContext.createGain();
    volume.gain.value = 0;

    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start();
  }

  await audioContext.resume();
}

export function setPlaying(nextPlaying) {
  if (nextPlaying === playing) return;

  const time = audioContext.currentTime;
  const targetVolume = nextPlaying ? 0.1 : 0;
  const duration = nextPlaying ? 0.025 : 0.075;

  if (typeof volume.gain.cancelAndHoldAtTime === "function") {
    volume.gain.cancelAndHoldAtTime(time);
  } else {
    // Certains navigateurs ne supportent pas la méthode ci-dessus (ex: Firefox)
    // Solution : d'autres appels si la 1ère méthode n'est pas reconnue.
    const currentVolume = volume.gain.value;
    volume.gain.cancelScheduledValues(time);
    volume.gain.setValueAtTime(currentVolume, time);
  }
  volume.gain.linearRampToValueAtTime(targetVolume, time + duration);
  playing = nextPlaying;
}
