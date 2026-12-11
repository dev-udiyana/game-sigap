"use strict";

const sigapAudio = (() => {
  const file = (name) => "assets/audio/" + name + ".wav";
  const buffers = new Map();
  const effects = new Map();
  let context;
  let master;
  let musicGain;
  let music;
  let muted = false;
  let playing = false;
  let onPage = true;

  function available() {
    return !muted && onPage && !document.hidden;
  }

  function initialize() {
    if (context) return true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    try {
      context = new AudioContext();
      master = context.createGain();
      musicGain = context.createGain();
      musicGain.gain.value = .46;
      musicGain.connect(master);
      master.connect(context.destination);
      return true;
    } catch {
      context = null;
      return false;
    }
  }

  function setContextState(running) {
    if (!context || context.state === "closed") return;
    const request = running ? context.resume() : context.suspend();
    request.catch(() => {});
  }

  function activatePlayback() {
    if (!available() || !initialize()) return false;
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch {
      // Older browsers can still play Web Audio under the default session.
    }
    sync();
    // Start a silent buffer inside the tap, before any WAV fetch or decode.
    try {
      const unlock = context.createBufferSource();
      unlock.buffer = context.createBuffer(1, 1, context.sampleRate);
      unlock.connect(master);
      unlock.onended = () => unlock.disconnect();
      unlock.start();
    } catch {
      // The normal playback path can still try to start the music.
    }
    return true;
  }

  function restIfIdle() {
    if (!playing && !music && effects.size === 0) setContextState(false);
  }

  function getBuffer(name) {
    if (buffers.has(name)) return buffers.get(name);
    const load = async () => {
      if (location.protocol !== "file:") {
        try {
          const response = await fetch(file(name));
          if (response.ok) return await context.decodeAudioData(await response.arrayBuffer());
        } catch {
          // A missing or unreadable WAV can be played from the original score.
        }
      }
      const { sampleRate } = sigapScore;
      const samples = sigapScore.render(name);
      const buffer = context.createBuffer(1, samples.length, sampleRate);
      buffer.getChannelData(0).set(samples);
      return buffer;
    };
    const buffer = load().catch(() => null);
    buffers.set(name, buffer);
    return buffer;
  }

  function stopEffects() {
    for (const entry of effects.values()) {
      if (entry.source) entry.source.stop();
    }
    effects.clear();
  }

  function endMusic(fade) {
    if (!music) return;
    const source = music;
    const now = context.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    if (fade) {
      musicGain.gain.setTargetAtTime(.001, now, .13);
      source.stop(now + .58);
    } else {
      music = null;
      source.stop();
    }
  }

  function sync() {
    if (!context) return;
    const enabled = available();
    master.gain.value = enabled ? .82 : 0;
    if (!enabled) {
      stopEffects();
      if (!playing) endMusic(false);
    }
    setContextState(enabled && (playing || !!music || effects.size > 0));
  }

  async function beginLoop() {
    const buffer = await getBuffer("bgm-loop");
    if (!playing || !available() || music || !buffer) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(musicGain);
    music = source;
    source.onended = () => {
      if (music === source) music = null;
      restIfIdle();
    };
    const now = context.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setValueAtTime(.001, now);
    musicGain.gain.setTargetAtTime(.46, now, .12);
    source.start();
  }

  function startMusic() {
    playing = true;
    if (!activatePlayback()) return;
    void beginLoop();
    for (const name of ["pick-up", "try-again", "correct", "finish"]) void getBuffer(name);
  }

  async function playEffect(name) {
    if (!context || !playing || !available() || effects.has(name)) return;
    const entry = { source: null };
    effects.set(name, entry);
    const buffer = await getBuffer(name);
    if (effects.get(name) !== entry) return;
    if (!buffer || !available()) {
      effects.delete(name);
      restIfIdle();
      return;
    }
    if (name === "correct" && music) {
      const now = context.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setTargetAtTime(.18, now, .056);
      musicGain.gain.setTargetAtTime(.46, now + .39, .18);
    }
    const source = context.createBufferSource();
    entry.source = source;
    source.buffer = buffer;
    source.connect(master);
    source.onended = () => {
      if (effects.get(name) === entry) effects.delete(name);
      restIfIdle();
    };
    source.start();
  }

  function setMuted(value) {
    muted = value;
    if (playing && available()) {
      if (activatePlayback() && !music) void beginLoop();
    } else {
      sync();
    }
  }

  function stopMusic({ fade = false } = {}) {
    playing = false;
    const fadeOut = fade && available();
    if (!fadeOut) stopEffects();
    endMusic(fadeOut);
    restIfIdle();
  }

  function visibilityChanged() {
    sync();
    if (playing && available() && context && !music) void beginLoop();
  }

  document.addEventListener("visibilitychange", visibilityChanged);
  window.addEventListener("pagehide", () => { onPage = false; visibilityChanged(); });
  window.addEventListener("pageshow", () => { onPage = true; visibilityChanged(); });

  return { startMusic, playEffect, setMuted, stopMusic };
})();
