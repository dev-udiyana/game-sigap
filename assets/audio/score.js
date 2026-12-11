"use strict";

// Original score. The same sample renderer supplies the WAV assets and file:// playback.
const sigapScore = (() => {
  const sampleRate = 22050;
  const beat = 60 / 124;
  const music = [
    { bass: 48, chord: [60, 64, 67], lead: [76, null, 79, 81, null, 79, 76, null] },
    { bass: 45, chord: [57, 60, 64], lead: [72, null, 76, 79, null, 76, null, 74] },
    { bass: 41, chord: [57, 60, 65], lead: [72, 74, 77, null, 76, null, 72, null] },
    { bass: 43, chord: [55, 59, 62], lead: [71, null, 74, 76, null, 74, 67, null] },
    { bass: 48, chord: [60, 64, 67], lead: [76, null, 79, 81, 84, null, 81, 79] },
    { bass: 40, chord: [55, 59, 64], lead: [76, null, 71, 74, 76, null, 79, null] },
    { bass: 41, chord: [57, 60, 65], lead: [81, null, 77, 76, 72, null, 74, null] },
    { bass: 43, chord: [55, 59, 62], lead: [71, 74, 79, null, 74, null, 71, null] },
  ];
  const effects = {
    "pick-up": { length: .15, notes: [[0, 81, .14, .36, "bell"]] },
    "try-again": { length: .37, notes: [[0, 67, .18, .29], [.13, 64, .22, .31]] },
    correct: { length: .56, notes: [[0, 72, .22, .33], [.082, 76, .25, .32], [.168, 79, .37, .37, "bell"]] },
    finish: {
      length: 1.12,
      notes: [[0, 72, .24, .31], [.11, 76, .23, .33], [.23, 79, .24, .34], [.39, 84, .69, .37, "bell"],
        [.39, 60, .52, .16, "bass"], [.39, 76, .55, .13], [.41, 79, .54, .14]],
    },
  };

  function render(name) {
    const loop = name === "bgm-loop";
    const duration = loop ? music.length * 4 * beat : effects[name].length;
    const samples = new Float32Array(Math.round(duration * sampleRate));

    function note(start, pitch, length, volume, voice = "pluck") {
      const offset = Math.round(start * sampleRate);
      const frequency = 440 * 2 ** ((pitch - 69) / 12);
      const step = 2 * Math.PI * frequency / sampleRate;
      const count = Math.round(length * sampleRate);
      for (let i = 0; i < count; i++) {
        const time = i / sampleRate;
        const attack = Math.min(1, time / (voice === "bass" ? .016 : .008));
        const release = Math.min(1, (count - i - 1) / (sampleRate * .045));
        const envelope = attack * release * Math.exp(-time / length * 3.8);
        const fundamental = Math.sin(step * i);
        let tone = fundamental;
        if (voice === "bell") {
          tone = .78 * fundamental + .15 * Math.sin(step * i * 2) + .07 * Math.sin(step * i * 3.98);
        } else if (voice === "pluck") {
          tone = .79 * fundamental + .16 * Math.sin(step * i * 2) * Math.exp(-time * 7) + .05 * Math.sin(step * i * 3);
        } else if (voice === "bass") {
          tone = .82 * fundamental + .18 * Math.sin(step * i * 2);
        }
        const position = offset + i;
        if (loop || position < samples.length) samples[position % samples.length] += tone * envelope * volume;
      }
    }

    if (loop) {
      music.forEach(({ bass, chord, lead }, index) => {
        const start = index * beat * 4;
        note(start, bass, .46, .25, "bass");
        note(start + 2 * beat, bass + 7, .41, .18, "bass");
        [1, 1.75, 3].forEach((pulse, pulseIndex) => {
          chord.forEach((pitch, chordIndex) => {
            note(start + pulse * beat + chordIndex * .019, pitch, .25, pulseIndex === 1 ? .046 : .07);
          });
        });
        lead.forEach((pitch, step) => {
          if (pitch !== null) note(start + step * beat / 2 + .012, pitch, .29, step % 2 ? .16 : .22);
        });
      });
    } else {
      for (const parameters of effects[name].notes) note(...parameters);
    }

    return samples;
  }

  return { render, sampleRate };
})();
