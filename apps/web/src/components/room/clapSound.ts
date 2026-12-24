let context: AudioContext | undefined;

/** Two claps, made from short bursts of noise. Silent where the browser does not allow sound yet. */
export function playClap(): void {
  try {
    context ??= new AudioContext();
    const audio = context;
    if (audio.state === "suspended") void audio.resume().catch(() => undefined);
    const start = audio.currentTime + 0.02;
    for (const offset of [0, 0.19]) {
      const length = Math.floor(audio.sampleRate * 0.12);
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let index = 0; index < length; index++) {
        const time = index / audio.sampleRate;
        // Two palms never land at once: three quick slaps, then the room.
        const slap = [0, 0.009, 0.018].reduce(
          (sum, at) => sum + (time >= at ? Math.exp(-(time - at) * 320) : 0),
          0,
        );
        samples[index] = (Math.random() * 2 - 1) * (slap * 0.5 + Math.exp(-time * 45) * 0.16);
      }
      const source = audio.createBufferSource();
      source.buffer = buffer;
      const band = audio.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 1_250;
      band.Q.value = 0.8;
      const volume = audio.createGain();
      volume.gain.value = 0.5;
      source.connect(band).connect(volume).connect(audio.destination);
      source.start(start + offset);
    }
  } catch {
    // The clap is also shown.
  }
}
