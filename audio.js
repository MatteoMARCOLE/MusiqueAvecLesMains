let audioContext;
// Même gamme que TP_Synthe
export const NOTES = [
  { nom: 'do',  freq: 261.63 },
  { nom: 'ré',  freq: 293.66 },
  { nom: 'mi',  freq: 329.63 },
  { nom: 'fa',  freq: 349.23 },
  { nom: 'sol', freq: 392.00 },
  { nom: 'la',  freq: 440.00 },
  { nom: 'si',  freq: 493.88 },
  { nom: 'do',  freq: 523.25 },
];
const instruments = {
  Left: { type: "sawtooth", frequency: NOTES[0].freq / 2, playing: false },
  Right: { type: "sine", frequency: NOTES[0].freq, playing: false },
};

export async function startAudio() {
  if (!audioContext) {
    audioContext = new AudioContext();

    for (const instrument of Object.values(instruments)) {
      const oscillator = new OscillatorNode(audioContext, {
        type: instrument.type,
        frequency: instrument.frequency,
      });
      instrument.oscillator = oscillator;

      const volume = new GainNode(audioContext, { gain: 0 });
      instrument.volume = volume;

      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start();
    }
  }

  await audioContext.resume();
}

export function setNote(hand, noteIndex) {
  const instrument = instruments[hand];
  if (!audioContext || !instrument || noteIndex === undefined) return;

  const note = NOTES[noteIndex];
  const frequency = note.freq / (hand === "Left" ? 2 : 1);
  instrument.oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  return frequency;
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
