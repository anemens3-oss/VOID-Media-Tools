import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Scissors } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { WaveformCanvas } from '@/components/audio/WaveformCanvas';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatTimePrecise } from '@/lib/format';
import {
  decodeMediaAudio,
  encodeMp3Blob,
  encodeWavBlob,
  extractPeaks,
  renderAudioBuffer,
} from '@/lib/audioEngine';
import { useSeo } from '@/lib/seo';

export function AudioTrimmerPage() {
  useSeo({
    title: 'Audio Trimmer',
    description: 'Trim audio clips visually with waveform preview, fade-in/out controls, and MP3 or WAV export.',
    canonicalPath: '/audio/trimmer',
  });

  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [format, setFormat] = useState<'mp3' | 'wav'>('mp3');
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const audioElRef = useRef<HTMLAudioElement>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; fileName: string } | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [audioUrl, result?.url]);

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
    try {
      const decoded = await decodeMediaAudio(selected);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult(null);
      setFile(selected);
      setAudioUrl(URL.createObjectURL(selected));
      setBuffer(decoded);
      setPeaks(extractPeaks(decoded, 110));
      setStartSec(0);
      setEndSec(Number(decoded.duration.toFixed(2)));
      setPlayhead(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode audio.');
    } finally {
      setProcessing(false);
    }
  };

  const togglePreview = () => {
    const el = audioElRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.currentTime = startSec;
      void el.play();
      setPlaying(true);
    }
  };

  const handleTrim = async () => {
    if (!file || !buffer) return;
    setError(null);
    setProcessing(true);
    setProgress(20);
    try {
      const sliced = await renderAudioBuffer(buffer, {
        startSec,
        endSec,
        fadeInSec: fadeIn,
        fadeOutSec: fadeOut,
      });
      const blob =
        format === 'wav'
          ? encodeWavBlob(sliced)
          : await encodeMp3Blob(sliced, 192, setProgress);
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: replaceExtension(file.name, format, '-trimmed'),
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Trimming failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setFile(null);
    setAudioUrl(null);
    setBuffer(null);
    setPeaks([]);
    setResult(null);
    setPlaying(false);
    setError(null);
  };

  const selectedLen = Math.max(0, endSec - startSec);

  return (
    <ToolWorkspace
      category="audio"
      title="Audio Trimmer"
      description="Cut audio clips precisely with visual waveform feedback, fade-in/out ramps, and clean MP3 or WAV export."
      badge="Instant Local · Web Audio API"
      error={error}
    >
      {!file && !processing && (
        <UploadZone
          accept="audio/*"
          onFileSelect={handleSelect}
          title="Drop an audio file to trim"
          formatsLabel="MP3, WAV, OGG, M4A, FLAC"
          maxSizeBytes={FILE_LIMITS.AUDIO_MAX}
        />
      )}

      {processing && !file && (
        <ProgressIndicator progress={50} indeterminate stage="Decoding waveform locally..." />
      )}

      {file && buffer && audioUrl && !result && (
        <div className="space-y-6">
          <audio
            ref={audioElRef}
            src={audioUrl}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              setPlayhead(t);
              if (t >= endSec) {
                e.currentTarget.pause();
                setPlaying(false);
              }
            }}
            onEnded={() => setPlaying(false)}
          />

          <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={togglePreview}
                  iconLeft={playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                >
                  {playing ? 'Pause' : 'Preview selection'}
                </Button>
                <span className="font-[var(--font-mono)] text-xs text-[#4C8DFF]">
                  {formatTimePrecise(selectedLen)} selected
                </span>
              </div>
              <button type="button" onClick={handleReset} className="text-xs text-[#969DA8] hover:text-[#F4F6F8] cursor-pointer">
                Change file
              </button>
            </div>

            <WaveformCanvas
              peaks={peaks}
              duration={buffer.duration}
              startSec={startSec}
              endSec={endSec}
              playheadSec={playhead}
              height={128}
              onSeek={(t) => {
                if (audioElRef.current) {
                  audioElRef.current.currentTime = t;
                  setPlayhead(t);
                }
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <SettingRow label="Start time" valueLabel={formatTimePrecise(startSec)}>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, endSec - 0.2)}
                  step={0.1}
                  value={startSec}
                  onChange={(e) => setStartSec(Number(e.target.value))}
                  className="void-slider"
                />
              </SettingRow>
              <SettingRow label="End time" valueLabel={formatTimePrecise(endSec)}>
                <input
                  type="range"
                  min={Math.min(buffer.duration, startSec + 0.2)}
                  max={buffer.duration}
                  step={0.1}
                  value={endSec}
                  onChange={(e) => setEndSec(Number(e.target.value))}
                  className="void-slider"
                />
              </SettingRow>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SettingsPanel title="Fades & export">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <SettingRow label="Fade in" valueLabel={`${fadeIn.toFixed(1)}s`}>
                    <input
                      type="range"
                      min={0}
                      max={Math.min(5, selectedLen / 2)}
                      step={0.1}
                      value={fadeIn}
                      onChange={(e) => setFadeIn(Number(e.target.value))}
                      className="void-slider"
                    />
                  </SettingRow>
                  <SettingRow label="Fade out" valueLabel={`${fadeOut.toFixed(1)}s`}>
                    <input
                      type="range"
                      min={0}
                      max={Math.min(5, selectedLen / 2)}
                      step={0.1}
                      value={fadeOut}
                      onChange={(e) => setFadeOut(Number(e.target.value))}
                      className="void-slider"
                    />
                  </SettingRow>
                </div>
              </SettingsPanel>
            </div>

            <div className="lg:col-span-5">
              <SettingsPanel
                title="Output format"
                footer={
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    loading={processing}
                    onClick={handleTrim}
                    iconLeft={<Scissors className="h-4 w-4" />}
                  >
                    Trim & export {format.toUpperCase()}
                  </Button>
                }
              >
                <FormatSelector<'mp3' | 'wav'>
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: 'mp3', label: 'MP3', note: '192 kbps' },
                    { value: 'wav', label: 'WAV', note: 'Lossless' },
                  ]}
                />
              </SettingsPanel>
            </div>
          </div>

          {processing && (
            <ProgressIndicator progress={progress} stage="Rendering trimmed clip..." fileName={file.name} />
          )}
        </div>
      )}

      {result && file && (
        <ResultPanel
          title="Audio trimmed"
          fileName={result.fileName}
          outputSize={result.blob.size}
          originalSize={file.size}
          mimeType={result.blob.type}
          extraMeta={[{ label: 'Trimmed Length', value: formatTimePrecise(selectedLen) }]}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={handleReset}
          preview={<audio src={result.url} controls className="w-full max-w-lg" />}
        />
      )}
    </ToolWorkspace>
  );
}
