import { useEffect, useRef, useState } from 'react';
import { Minimize2 } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow } from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatBytes, formatDuration } from '@/lib/format';
import { decodeMediaAudio, encodeMp3Blob, renderAudioBuffer } from '@/lib/audioEngine';
import { useSeo } from '@/lib/seo';

export function AudioCompressorPage() {
  useSeo({
    title: 'Audio Compressor',
    description: 'Reduce audio file size by adjusting bitrate, sample rate, mono downmix, and dynamic compression.',
    canonicalPath: '/audio/compressor',
  });

  const [file, setFile] = useState<File | null>(null);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [bitrate, setBitrate] = useState(96);
  const [sampleRate, setSampleRate] = useState(44100);
  const [mono, setMono] = useState(false);
  const [normalize, setNormalize] = useState(true);
  const [dynamics, setDynamics] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; fileName: string } | null>(null);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
      abortRef.current?.abort();
    };
  }, [result?.url]);

  const handleSelect = async (selected: File) => {
    setError(null);
    if (!selected.type.startsWith('audio/')) {
      setError('Please select a valid audio file.');
      return;
    }
    const sizeErr = validateFileSize(selected, FILE_LIMITS.AUDIO_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    setProcessing(true);
    setStage('Analyzing audio file...');
    try {
      const decoded = await decodeMediaAudio(selected);
      setFile(selected);
      setBuffer(decoded);
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode audio.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCompress = async () => {
    if (!file || !buffer) return;
    setError(null);
    setProcessing(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      setStage('Applying audio processing...');
      const rendered = await renderAudioBuffer(buffer, {
        sampleRate,
        channels: mono ? 1 : buffer.numberOfChannels >= 2 ? 2 : 1,
        normalize,
        compress: dynamics,
      });
      setStage(`Encoding compressed MP3 (${bitrate} kbps)...`);
      const blob = await encodeMp3Blob(rendered, bitrate, setProgress, controller.signal);
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: replaceExtension(file.name, 'mp3', '-compressed'),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Compression cancelled.');
      } else {
        setError(err instanceof Error ? err.message : 'Audio compression failed.');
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
    setResult(null);
    setError(null);
  };

  const estimatedBytes = buffer ? Math.round((bitrate * 1000 * buffer.duration) / 8) : 0;

  return (
    <ToolWorkspace
      category="audio"
      title="Audio Compressor"
      description="Shrink podcasts, voice recordings, and music files with bitrate control, mono downmix, and loudness normalization."
      badge="Instant Local · Web Audio + LAME"
      error={error}
    >
      {!file && !processing && (
        <UploadZone
          accept="audio/*"
          onFileSelect={handleSelect}
          title="Drop an audio file to compress"
          formatsLabel="MP3, WAV, OGG, M4A, FLAC"
          maxSizeBytes={FILE_LIMITS.AUDIO_MAX}
        />
      )}

      {processing && !file && (
        <ProgressIndicator progress={50} indeterminate stage={stage} />
      )}

      {file && buffer && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-[var(--font-mono)] text-xs text-[#F4F6F8] max-w-[260px]">
                  {file.name}
                </span>
                <button type="button" onClick={handleReset} className="text-xs text-[#969DA8] hover:text-[#F4F6F8] cursor-pointer">
                  Change
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="rounded-xl border border-[#1E242E] bg-[#0B0D10] p-4">
                  <p className="text-[10px] uppercase tracking-wider text-[#626B78]">Current Size</p>
                  <p className="mt-1 font-[var(--font-mono)] text-lg text-[#F4F6F8]">{formatBytes(file.size)}</p>
                </div>
                <div className="rounded-xl border border-[#253B5E] bg-[#101824] p-4">
                  <p className="text-[10px] uppercase tracking-wider text-[#4C8DFF]">Est. Output</p>
                  <p className="mt-1 font-[var(--font-mono)] text-lg text-[#F4F6F8]">~{formatBytes(estimatedBytes)}</p>
                </div>
              </div>
              <p className="text-xs text-[#626B78] font-[var(--font-mono)]">
                Duration: {formatDuration(buffer.duration)} · {buffer.sampleRate} Hz
              </p>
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

          <div className="lg:col-span-6">
            <SettingsPanel
              title="Compression settings"
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleCompress}
                  iconLeft={<Minimize2 className="h-4 w-4" />}
                >
                  Compress audio
                </Button>
              }
            >
              <SettingRow label="Target MP3 bitrate" valueLabel={`${bitrate} kbps`}>
                <div className="grid grid-cols-5 gap-2">
                  {[48, 64, 96, 128, 192].map((b) => (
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

              <SettingRow label="Sample rate">
                <div className="grid grid-cols-3 gap-2">
                  {[22050, 32000, 44100].map((sr) => (
                    <button
                      key={sr}
                      type="button"
                      onClick={() => setSampleRate(sr)}
                      className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs cursor-pointer ${
                        sampleRate === sr
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8]'
                      }`}
                    >
                      {(sr / 1000).toFixed(1)} kHz
                    </button>
                  ))}
                </div>
              </SettingRow>

              <div className="space-y-2.5 pt-1">
                {[
                  {
                    checked: mono,
                    set: setMono,
                    label: 'Downmix to Mono',
                    hint: 'Ideal for voice notes and podcasts.',
                  },
                  {
                    checked: normalize,
                    set: setNormalize,
                    label: 'Peak normalize volume',
                    hint: 'Raises quiet audio to a clean peak level.',
                  },
                  {
                    checked: dynamics,
                    set: setDynamics,
                    label: 'Apply dynamic range compressor',
                    hint: 'Evens out loud and quiet sections.',
                  },
                ].map((opt) => (
                  <label
                    key={opt.label}
                    className="flex items-start gap-3 rounded-xl border border-[#1E242E] bg-[#13161C] p-3 cursor-pointer hover:border-[#2B323E]"
                  >
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={(e) => opt.set(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#4C8DFF]"
                    />
                    <span>
                      <span className="block text-xs font-medium text-[#F4F6F8]">{opt.label}</span>
                      <span className="block text-[11px] text-[#626B78]">{opt.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </SettingsPanel>
          </div>
        </div>
      )}

      {result && file && (
        <ResultPanel
          title="Audio compressed"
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
