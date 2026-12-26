export interface BinaryVideoInfo {
  container: string;
  brand?: string;
  codecsDetected: string[];
}

export async function sniffVideoContainer(file: File): Promise<BinaryVideoInfo> {
  const headSize = Math.min(file.size, 262144);
  const buf = await file.slice(0, headSize).arrayBuffer();
  const bytes = new Uint8Array(buf);
  const text = new TextDecoder('iso-8859-1').decode(bytes);

  const codecs: string[] = [];
  let container = 'Unknown';
  let brand: string | undefined;

  // MP4 / MOV / M4V (ISO BMFF)
  if (text.length >= 12 && text.slice(4, 8) === 'ftyp') {
    brand = text.slice(8, 12).trim();
    if (brand.startsWith('qt')) container = 'QuickTime (MOV)';
    else if (brand.startsWith('M4V')) container = 'M4V Video';
    else container = 'MPEG-4 (MP4)';

    if (text.includes('avc1') || text.includes('avc3')) codecs.push('H.264 / AVC');
    if (text.includes('hev1') || text.includes('hvc1')) codecs.push('H.265 / HEVC');
    if (text.includes('av01')) codecs.push('AV1');
    if (text.includes('vp09')) codecs.push('VP9');
    if (text.includes('mp4a')) codecs.push('AAC Audio');
    if (text.includes('Opus')) codecs.push('Opus Audio');
    if (text.includes('ac-3')) codecs.push('AC-3 Audio');
  } else if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    // EBML: WebM or Matroska (MKV)
    if (text.toLowerCase().includes('webm')) container = 'WebM';
    else container = 'Matroska (MKV)';

    if (text.includes('V_VP8')) codecs.push('VP8');
    if (text.includes('V_VP9')) codecs.push('VP9');
    if (text.includes('V_AV1')) codecs.push('AV1');
    if (text.includes('V_MPEG4/ISO/AVC')) codecs.push('H.264 / AVC');
    if (text.includes('V_MPEGH/ISO/HEVC')) codecs.push('H.265 / HEVC');
    if (text.includes('A_OPUS')) codecs.push('Opus Audio');
    if (text.includes('A_VORBIS')) codecs.push('Vorbis Audio');
    if (text.includes('A_AAC')) codecs.push('AAC Audio');
  } else if (text.slice(0, 4) === 'RIFF' && text.slice(8, 12) === 'AVI ') {
    container = 'AVI';
  }

  return {
    container,
    brand,
    codecsDetected: Array.from(new Set(codecs)),
  };
}
