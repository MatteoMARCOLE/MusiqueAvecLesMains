let audioContext;
const instruments = {
  Left: { type: "triangle", frequency: 220, playing: false },
  Right: { type: "sine", frequency: 440, playing: false },
};

export async function startAudio() {
  if (!audioContext) {
    audioContext = new AudioContext();

    for (const instrument of Object.values(instruments)) {
      const oscillator = audioContext.createOscillator();
      oscillator.type = instrument.type;
      oscillator.frequency.value = instrument.frequency;

      const volume = audioContext.createGain();
      volume.gain.value = 0;
      instrument.volume = volume;

      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start();
    }
  }

  await audioContext.resume();
}

export function setPlaying(hand, nextPlaying) {
  const instrument = instruments[hand];
  if (!audioContext || !instrument || nextPlaying === instrument.playing) return;

  const time = audioContext.currentTime;
  const targetVolume = nextPlaying ? 0.1 : 0;
  const duration = nextPlaying ? 0.025 : 0.075;

  instrument.volume.gain.cancelAndHoldAtTime(time);
  instrument.volume.gain.linearRampToValueAtTime(targetVolume, time + duration);
  instrument.playing = nextPlaying;
}

export function stopAllSounds() {
  for (const hand of Object.keys(instruments)) setPlaying(hand, false);
}
