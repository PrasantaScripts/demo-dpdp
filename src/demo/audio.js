// A short generated sound used wherever the app plays a notice read aloud.
// It is a soft two-note chime, not a recording of anyone.

const SAMPLE_RATE = 8000;

function writeText(view, offset, text) {
  for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index));
}

/** A WAV file (16-bit mono) of about 1.6 seconds. */
export function placeholderChime() {
  const notes = [{ frequency: 523.25, seconds: 0.8 }, { frequency: 659.25, seconds: 0.8 }];
  let sampleCount = 0;
  for (const note of notes) sampleCount += Math.round(note.seconds * SAMPLE_RATE);

  const buffer = new ArrayBuffer(44 + sampleCount * 2);
  const view = new DataView(buffer);
  writeText(view, 0, 'RIFF');
  view.setUint32(4, 36 + sampleCount * 2, true);
  writeText(view, 8, 'WAVE');
  writeText(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(view, 36, 'data');
  view.setUint32(40, sampleCount * 2, true);

  let offset = 44;
  for (const note of notes) {
    const length = Math.round(note.seconds * SAMPLE_RATE);
    for (let index = 0; index < length; index += 1) {
      // Fade each note out so it sounds like a soft bell.
      const envelope = Math.exp((-4 * index) / length);
      const sample = Math.sin((2 * Math.PI * note.frequency * index) / SAMPLE_RATE) * envelope * 0.3;
      view.setInt16(offset, Math.round(sample * 32767), true);
      offset += 2;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}
