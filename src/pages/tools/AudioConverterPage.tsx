import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { WaveformCanvas } from '@/components/audio/WaveformCanvas';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatBytes, formatDuration } from '@/lib/format';
import {
  decodeMediaAudio,
  detectRecordedAudioMime,
  encodeMp3Blob,
  encodeWavBlob,
  extractPeaks,
  recordAudioBuffer,
  renderAudioBuffer,
  type AudioOutputFormat,
} from '@/lib/audioEngine';
import { useSeo } from '@/lib/seo';

export function AudioConverterPage() {
  useSeo({
    title: 'Audio Converter',
    description: 'Convert audio files to MP3, WAV, OGG, or M4A directly in your browser with sample rate and bitrate control.',
    canonicalPath: '/audio/converter',
  });

  const [file, setFile] = useState<File | null>(null);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [format, setFormat] = useState<AudioOutputFormat>('mp3');
  const [bitrate, setBitrate] = useState(192);
  const [sampleRate, setSampleRate] = useState(44100);
  const [channels, setChannels] = useState<1 | 2>(2);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; fileName: string } | null>(null);

  const oggMime = detectRecordedAudioMime('ogg');
  const m4aMime = detectRecordedAudioMime('m4a');

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
      abortRef.current?.abort();
    };
  }, [result?.url]);

  const handleSelect = async (selected: File) => {
    setError(null);
    if (!selected.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(selected.name)) {
      setError('Please select a valid audio file (MP3, WAV, OGG, M4A, FLAC, or WebM).');
      return;
    }
    const sizeErr = validateFileSize(selected, FILE_LIMITS.AUDIO_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    setProcessing(true);
    setProgress(20);
    setStage('Decoding audio locally...');
    try {
      const decoded = await decodeMediaAudio(selected);
      setBuffer(decoded);
      setPeaks(extractPeaks(decoded, 96));
      setSampleRate(decoded.sampleRate >= 48000 ? 48000 : 44100);
      setChannels(decoded.numberOfChannels >= 2 ? 2 : 1);
      setFile(selected);
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode audio file.');
    } finally {
      setProcessing(false);
      setProgress(0);
    }
  };

  const handleConvert = async () => {
    if (!file || !buffer) return;
    setError(null);
    setProcessing(true);
    setProgress(5);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      setStage('Resampling audio buffer...');
      const rendered = await renderAudioBuffer(buffer, { sampleRate, channels });

      let outBlob: Blob;
      let ext = format;
      if (format === 'wav') {
        setStage('Encoding lossless 16-bit WAV...');
        setProgress(70);
        outBlob = encodeWavBlob(rendered);
        setProgress(100);
      } else if (format === 'mp3') {
        setStage(`Encoding MP3 at ${bitrate} kbps...`);
        outBlob = await encodeMp3Blob(rendered, bitrate, setProgress, controller.signal);
      } else {
        const mime = format === 'ogg' ? oggMime : m4aMime;
        if (!mime) {
          throw new Error(`Your browser does not support native ${format.toUpperCase()} encoding. Try MP3 or WAV.`);
        }
        setStage(`Recording ${format.toUpperCase()} stream in real time...`);
        if (mime.includes('webm')) ext = 'ogg';
        outBlob = await recordAudioBuffer(rendered, mime, bitrate * 1000, setProgress, controller.signal);
      }

      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob: outBlob,
        url: URL.createObjectURL(outBlob),
        fileName: replaceExtension(file.name, ext, '-void'),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Conversion cancelled.');
      } else {
        setError(err instanceof Error ? err.message : 'Audio conversion failed.');
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    if (result?.url) URL.revokeObjectURL(result.url);
    setFile(null);
    setBuffer(null);
    setPeaks([]);
    setResult(null);
    setError(null);
    setProgress(0);
  };

  return (
    <ToolWorkspace
      category="audio"
      title="Audio Converter"
      description="Convert audio files between MP3, WAV, OGG, and M4A locally with sample rate and channel controls."
      badge="Instant Local · Web Audio + LAME"
      error={error}
    >
      {!file && !processing && (
        <UploadZone
          accept="audio/*"
          onFileSelect={handleSelect}
          title="Drop your audio file here"
          formatsLabel="MP3, WAV, OGG, M4A, FLAC, AAC"
          maxSizeBytes={FILE_LIMITS.AUDIO_MAX}
        />
      )}

      {processing && !file && (
        <ProgressIndicator progress={progress} indeterminate stage={stage} />
      )}

      {file && buffer && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="truncate font-[var(--font-mono)] text-xs text-[#F4F6F8] max-w-[260px]">
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs text-[#969DA8] hover:text-[#F4F6F8] cursor-pointer"
                >
                  Change file
                </button>
              </div>
              <WaveformCanvas peaks={peaks} duration={buffer.duration} />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#626B78]">Duration</p>
                  <p className="mt-0.5 font-[var(--font-mono)] text-[#F4F6F8]">{formatDuration(buffer.duration)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#626B78]">Size</p>
                  <p className="mt-0.5 font-[var(--font-mono)] text-[#F4F6F8]">{formatBytes(file.size)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#626B78]">Sample Rate</p>
                  <p className="mt-0.5 font-[var(--font-mono)] text-[#F4F6F8]">{buffer.sampleRate} Hz</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#626B78]">Channels</p>
                  <p className="mt-0.5 font-[var(--font-mono)] text-[#F4F6F8]">
                    {buffer.numberOfChannels >= 2 ? 'Stereo' : 'Mono'}
                  </p>
                </div>
              </div>
            </div>

            {processing && (
              <ProgressIndicator
                progress={progress}
                stage={stage}
                fileName={file.name}
                onCancel={() => abortRef.current?.abort()}
              />
            )}
          </div>

          <div className="lg:col-span-5">
            <SettingsPanel
              title="Output settings"
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleConvert}
                  iconLeft={<RefreshCw className="h-4 w-4" />}
                >
                  Convert to {format.toUpperCase()}
                </Button>
              }
            >
              <SettingRow label="Output format">
                <FormatSelector<AudioOutputFormat>
                  value={format}
                  onChange={setFormat}
                  disabledValues={[
                    ...(!oggMime ? (['ogg'] as AudioOutputFormat[]) : []),
                    ...(!m4aMime ? (['m4a'] as AudioOutputFormat[]) : []),
                  ]}
                  options={[
                    { value: 'mp3', label: 'MP3', note: 'Fast local' },
                    { value: 'wav', label: 'WAV', note: 'Lossless' },
                    { value: 'ogg', label: 'OGG', note: oggMime ? 'Real-time' : 'N/A' },
                    { value: 'm4a', label: 'M4A', note: m4aMime ? 'Real-time' : 'N/A' },
                  ]}
                />
              </SettingRow>

              {format !== 'wav' && (
                <SettingRow label="Bitrate" valueLabel={`${bitrate} kbps`}>
                  <div className="grid grid-cols-4 gap-2">
                    {[96, 128, 192, 320].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBitrate(b)}
                        className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs cursor-pointer transition-colors ${
                          bitrate === b
                            ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                            : 'border-[#252B34] bg-[#151920] text-[#969DA8] hover:text-[#F4F6F8]'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </SettingRow>
              )}

              <SettingRow label="Sample rate">
                <div className="grid grid-cols-3 gap-2">
                  {[22050, 44100, 48000].map((sr) => (
                    <button
                      key={sr}
                      type="button"
                      onClick={() => setSampleRate(sr)}
                      className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs cursor-pointer transition-colors ${
                        sampleRate === sr
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8] hover:text-[#F4F6F8]'
                      }`}
                    >
                      {(sr / 1000).toFixed(sr === 22050 ? 2 : 1)} kHz
                    </button>
                  ))}
                </div>
              </SettingRow>

              <SettingRow label="Channels">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { v: 2 as const, label: 'Stereo' },
                    { v: 1 as const, label: 'Mono' },
                  ].map((c) => (
                    <button
                      key={c.v}
                      type="button"
                      onClick={() => setChannels(c.v)}
                      className={`rounded-lg border py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        channels === c.v
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8] hover:text-[#F4F6F8]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </SettingRow>

              {(format === 'ogg' || format === 'm4a') && (
                <p className="rounded-xl border border-[#252B34] bg-[#141820] px-3 py-2 text-[11px] text-[#969DA8]">
                  Browser-native {format.toUpperCase()} encoding uses MediaRecorder and runs at 1× playback speed. For instant encoding, choose MP3 or WAV.
                </p>
              )}
            </SettingsPanel>
          </div>
        </div>
      )}

      {result && file && (
        <ResultPanel
          title="Audio converted"
          fileName={result.fileName}
          outputSize={result.blob.size}
          originalSize={file.size}
          mimeType={result.blob.type}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={handleReset}
          preview={<audio src={result.url} controls className="w-full max-w-lg" />}
        />
      )}
    </ToolWorkspace>
  );
}
