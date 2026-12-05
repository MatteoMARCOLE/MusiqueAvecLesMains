const button = document.querySelector("#test-audio");
let audioContext;

button.addEventListener("click", async () => {
  audioContext ??= new AudioContext();
  await audioContext.resume();

  const oscillator = audioContext.createOscillator();
  oscillator.type = "sine";
  oscillator.frequency.value = 440;

  const volume = audioContext.createGain();
  volume.gain.value = 0.1;

  oscillator.connect(volume);
  volume.connect(audioContext.destination);

  const startTime = audioContext.currentTime;
  oscillator.start(startTime);
  oscillator.stop(startTime + 0.5);
});
