import { useEffect, useRef, useState } from 'react';
import { AudioLines } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { WaveformCanvas } from '@/components/audio/WaveformCanvas';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatDuration } from '@/lib/format';
import {
  decodeMediaAudio,
  encodeMp3Blob,
  encodeWavBlob,
  extractPeaks,
} from '@/lib/audioEngine';
import { useSeo } from '@/lib/seo';

export function AudioExtractorPage({ embedded = false }: { embedded?: boolean } = {}) {
  useSeo({
    title: 'Извлечение аудио из видео — MP3 и WAV',
    description: 'Отделите звуковую дорожку от локального видеофайла и сохраните в MP3 или WAV без потерь.',
    canonicalPath: '/audio/extractor',
  });

  const [file, setFile] = useState<File | null>(null);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [format, setFormat] = useState<'mp3' | 'wav'>('mp3');
  const [bitrate, setBitrate] = useState(192);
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
    if (!selected.type.startsWith('video/') && !/\.(mp4|webm|mov|mkv|m4v)$/i.test(selected.name)) {
      setError('Please select a valid video file (MP4, WebM, MOV, or MKV).');
      return;
    }
    const sizeErr = validateFileSize(selected, FILE_LIMITS.VIDEO_LOCAL_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    setProcessing(true);
    setStage('Decoding audio track from video...');
    try {
      const decoded = await decodeMediaAudio(selected);
      setFile(selected);
      setBuffer(decoded);
      setPeaks(extractPeaks(decoded, 96));
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult(null);
    } catch {
      setError('No readable audio track found in this video, or the audio codec is unsupported by your browser.');
    } finally {
      setProcessing(false);
    }
  };

  const handleExtract = async () => {
    if (!file || !buffer) return;
    setError(null);
    setProcessing(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let outBlob: Blob;
      if (format === 'wav') {
        setStage('Encoding lossless WAV soundtrack...');
        setProgress(70);
        outBlob = encodeWavBlob(buffer);
        setProgress(100);
      } else {
        setStage(`Encoding MP3 soundtrack (${bitrate} kbps)...`);
        outBlob = await encodeMp3Blob(buffer, bitrate, setProgress, controller.signal);
      }
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob: outBlob,
        url: URL.createObjectURL(outBlob),
        fileName: replaceExtension(file.name, format, '-audio'),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Extraction cancelled.');
      } else {
        setError(err instanceof Error ? err.message : 'Audio extraction failed.');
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
      title="Извлечение аудио"
      description="Отделите звуковую дорожку от видеофайла и сохраните её в MP3 или WAV без потерь."
      badge="Локально · Web Audio API"
      error={error}
      embedded={embedded}
    >
      {!file && !processing && (
        <UploadZone
          accept="video/*"
          onFileSelect={handleSelect}
          title="Перетащите видеофайл для извлечения звука"
          subtitle="или выберите файл с устройства"
          formatsLabel="MP4, WebM, MOV, M4V"
          maxSizeBytes={FILE_LIMITS.VIDEO_LOCAL_MAX}
        />
      )}

      {processing && !file && (
        <ProgressIndicator progress={50} indeterminate stage={stage} />
      )}

      {file && buffer && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-[var(--font-mono)] text-[#F4F6F8] max-w-[260px]">
                  {file.name}
                </span>
                <button type="button" onClick={handleReset} className="text-[#969DA8] hover:text-[#F4F6F8] cursor-pointer">
                  Change video
                </button>
              </div>
              <WaveformCanvas peaks={peaks} duration={buffer.duration} />
              <div className="flex flex-wrap gap-6 text-xs font-[var(--font-mono)] text-[#969DA8]">
                <span>Duration: {formatDuration(buffer.duration)}</span>
                <span>{buffer.sampleRate} Hz</span>
                <span>{buffer.numberOfChannels >= 2 ? 'Stereo' : 'Mono'}</span>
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
              title="Extraction settings"
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleExtract}
                  iconLeft={<AudioLines className="h-4 w-4" />}
                >
                  Extract as {format.toUpperCase()}
                </Button>
              }
            >
              <SettingRow label="Output format">
                <FormatSelector<'mp3' | 'wav'>
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: 'mp3', label: 'MP3', note: 'Compact' },
                    { value: 'wav', label: 'WAV', note: 'Lossless' },
                  ]}
                />
              </SettingRow>

              {format === 'mp3' && (
                <SettingRow label="MP3 bitrate" valueLabel={`${bitrate} kbps`}>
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
            </SettingsPanel>
          </div>
        </div>
      )}

      {result && file && (
        <ResultPanel
          title="Audio extracted"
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
