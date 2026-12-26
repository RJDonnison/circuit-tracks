export const customSampleCount = 4;
const rate = 24_000;
const maxFrames = rate * 4;

export async function importSample(file) {
  if (file.size > 8_000_000)
    throw new Error("Choose an audio file under 8 MB.");
  const decoder = new OfflineAudioContext(1, 1, rate);
  const buffer = await decoder.decodeAudioData(await file.arrayBuffer());
  if (buffer.length > maxFrames)
    throw new Error("Choose an audio file no longer than 4 seconds.");
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  let bytes = "";
  for (let frame = 0; frame < buffer.length; frame++) {
    const value = Math.max(
      -32768,
      Math.min(32767, Math.round((left[frame] + right[frame]) * 16384)),
    );
    bytes += String.fromCharCode(value & 255, (value >> 8) & 255);
  }
  return { name: file.name.slice(0, 160), pcm: btoa(bytes) };
}

export function validSample(sample) {
  if (sample === null) return true;
  if (
    !sample ||
    typeof sample.name !== "string" ||
    !sample.name.length ||
    sample.name.length > 160 ||
    typeof sample.pcm !== "string" ||
    sample.pcm.length > Math.ceil((maxFrames * 2) / 3) * 4
  )
    return false;
  try {
    const size = atob(sample.pcm).length;
    return size > 0 && size <= maxFrames * 2 && size % 2 === 0;
  } catch {
    return false;
  }
}

export function sampleBuffer(context, sample) {
  if (!sample) return null;
  const bytes = atob(sample.pcm);
  const buffer = context.createBuffer(1, bytes.length / 2, rate);
  const channel = buffer.getChannelData(0);
  for (let frame = 0; frame < channel.length; frame++) {
    const offset = frame * 2;
    const unsigned =
      bytes.charCodeAt(offset) | (bytes.charCodeAt(offset + 1) << 8);
    channel[frame] = (unsigned < 32768 ? unsigned : unsigned - 65536) / 32768;
  }
  return buffer;
}
