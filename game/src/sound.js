// Sound, synthesised with WebAudio and nothing else: no sound files, no network. The context
// is made on the first user gesture (browsers block audio before one); every call is guarded,
// so a game with sound off or audio blocked still plays.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** Call from any user gesture so the browser lets the game make sound. */
  function unlock() {
    const audio = ensure();
    if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
  }

  function tone(frequency, duration, type, volume, when = 0, slideTo = null) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    try {
      const start = audio.currentTime + when;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.05);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** Two quick gobbles when the turkey grabs corn or pie. */
    pickup() {
      tone(520, 0.09, 'square', 0.08, 0, 780);
      tone(660, 0.09, 'square', 0.08, 0.09, 880);
    },
    /** A bright chime when the golden feather is caught. */
    feather() {
      tone(880, 0.12, 'sine', 0.1, 0, 1320);
      tone(1320, 0.18, 'sine', 0.08, 0.1);
    },
    /** A soft whoosh as the turkey leaves the ground. */
    jump() {
      tone(300, 0.16, 'sine', 0.05, 0, 620);
    },
    /** A low thud when the turkey stumbles and the farmer lunges. */
    stumble() {
      tone(140, 0.22, 'sawtooth', 0.12, 0, 70);
    },
    /** A short warning grunt when the farmer gets dangerously close. */
    grunt() {
      tone(110, 0.18, 'sawtooth', 0.1, 0, 85);
      tone(95, 0.18, 'sawtooth', 0.1, 0.16, 70);
    },
    /** A little fanfare when the turkey escapes the farm for good. */
    fanfare() {
      const notes = [523, 659, 784, 1047];
      for (let index = 0; index < notes.length; index += 1) {
        tone(notes[index], 0.22, 'triangle', 0.12, index * 0.13);
      }
      tone(1319, 0.5, 'triangle', 0.1, 0.55);
    },
  };
}
