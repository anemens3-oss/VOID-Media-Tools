import { useEffect, useRef, useState } from 'react';
import { Scissors } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow } from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, getExtension, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatTimePrecise } from '@/lib/format';
import { runFFmpegCommand, terminateFFmpeg } from '@/lib/ffmpegClient';
import { useSeo } from '@/lib/seo';

export function VideoTrimmerPage() {
  useSeo({
    title: 'Video Trimmer',
    description: 'Trim video clips cleanly by start and end timestamps locally inside your browser.',
    canonicalPath: '/video/trimmer',
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(5);
  const [mode, setMode] = useState<'copy' | 'accurate'>('copy');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; fileName: string } | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [videoUrl, result?.url]);

  const handleSelect = (selected: File) => {
    setError(null);
    if (!selected.type.startsWith('video/')) {
      setError('Please select a valid video file.');
      return;
    }
    const sizeErr = validateFileSize(selected, FILE_LIMITS.VIDEO_FFMPEG_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);
    setFile(selected);
    setVideoUrl(URL.createObjectURL(selected));
    setStartSec(0);
  };

  const handleTrim = async () => {
    if (!file || !duration) return;
    setError(null);
    setProcessing(true);
    setProgress(2);

    const ext = getExtension(file.name) || 'mp4';
    const inputName = `trim_in.${ext}`;
    const outputName = `trim_out.${ext === 'webm' ? 'webm' : 'mp4'}`;
    const outFmt = ext === 'webm' ? 'webm' : 'mp4';
    const clipDuration = Math.max(0.2, endSec - startSec);

    const args =
      mode === 'copy'
        ? ['-ss', startSec.toFixed(2), '-i', inputName, '-t', clipDuration.toFixed(2), '-c', 'copy', '-y', outputName]
        : outFmt === 'webm'
          ? ['-ss', startSec.toFixed(2), '-i', inputName, '-t', clipDuration.toFixed(2), '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '1.4M', '-c:a', 'libopus', '-b:a', '96k', '-y', outputName]
          : ['-ss', startSec.toFixed(2), '-i', inputName, '-t', clipDuration.toFixed(2), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-c:a', 'aac', '-movflags', '+faststart', '-y', outputName];

    try {
      const { blob } = await runFFmpegCommand(
        file,
        inputName,
        outputName,
        args,
        outFmt === 'webm' ? 'video/webm' : 'video/mp4',
        setProgress,
        setStage,
      );
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: replaceExtension(file.name, outFmt, '-trimmed'),
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video trimming failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    terminateFFmpeg();
    setProcessing(false);
    setProgress(0);
    setError('Trimming cancelled.');
  };

  const handleReset = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setFile(null);
    setVideoUrl(null);
    setResult(null);
    setDuration(0);
    setError(null);
  };

  return (
    <ToolWorkspace
      category="video"
      title="Video Trimmer"
      description="Cut video segments with exact start and end timestamps locally using FFmpeg.wasm."
      badge="Local · FFmpeg.wasm"
      error={error}
    >
      {!file && (
        <UploadZone
          accept="video/*"
          onFileSelect={handleSelect}
          title="Drop a video to trim"
          formatsLabel="MP4, WebM, MOV, MKV"
          maxSizeBytes={FILE_LIMITS.VIDEO_FFMPEG_MAX}
        />
      )}

      {file && videoUrl && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#252B34] bg-[#08090B] overflow-hidden">
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                playsInline
                className="max-h-[380px] w-full bg-black object-contain"
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration || 0;
                  setDuration(d);
                  setEndSec(Number(d.toFixed(1)));
                }}
              />
            </div>

            {processing && (
              <ProgressIndicator
                progress={progress}
                stage={stage || 'Cutting video segment...'}
                fileName={file.name}
                onCancel={handleCancel}
              />
            )}
          </div>

          <div className="lg:col-span-5">
            <SettingsPanel
              title="Trim range"
              subtitle={`Selected duration: ${formatTimePrecise(Math.max(0, endSec - startSec))}`}
              footer={
                <div className="space-y-2">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    loading={processing}
                    onClick={handleTrim}
                    iconLeft={<Scissors className="h-4 w-4" />}
                  >
                    Trim video
                  </Button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full pt-1 text-xs text-[#626B78] hover:text-[#F4F6F8] cursor-pointer"
                  >
                    Change video
                  </button>
                </div>
              }
            >
              <SettingRow label="Start time" valueLabel={formatTimePrecise(startSec)}>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, endSec - 0.2)}
                  step={0.1}
                  value={startSec}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setStartSec(v);
                    if (videoRef.current) videoRef.current.currentTime = v;
                  }}
                  className="void-slider"
                />
              </SettingRow>

              <SettingRow label="End time" valueLabel={formatTimePrecise(endSec)}>
                <input
                  type="range"
                  min={Math.min(duration || 1, startSec + 0.2)}
                  max={duration || 1}
                  step={0.1}
                  value={endSec}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setEndSec(v);
                    if (videoRef.current) videoRef.current.currentTime = v;
                  }}
                  className="void-slider"
                />
              </SettingRow>

              <SettingRow label="Cut mode">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('copy')}
                    className={`rounded-xl border px-3 py-2 text-left cursor-pointer transition-colors ${
                      mode === 'copy'
                        ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                        : 'border-[#252B34] bg-[#151920] text-[#969DA8]'
                    }`}
                  >
                    <span className="block text-xs font-medium">Fast Copy</span>
                    <span className="block text-[10px] text-[#626B78]">No quality loss</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('accurate')}
                    className={`rounded-xl border px-3 py-2 text-left cursor-pointer transition-colors ${
                      mode === 'accurate'
                        ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                        : 'border-[#252B34] bg-[#151920] text-[#969DA8]'
                    }`}
                  >
                    <span className="block text-xs font-medium">Frame Accurate</span>
                    <span className="block text-[10px] text-[#626B78]">Re-encodes clip</span>
                  </button>
                </div>
              </SettingRow>
            </SettingsPanel>
          </div>
        </div>
      )}

      {result && file && (
        <ResultPanel
          title="Video trimmed"
          fileName={result.fileName}
          outputSize={result.blob.size}
          originalSize={file.size}
          mimeType={result.blob.type}
          extraMeta={[{ label: 'Duration', value: formatTimePrecise(Math.max(0, endSec - startSec)) }]}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={handleReset}
          preview={
            <video src={result.url} controls playsInline className="max-h-[360px] w-full rounded-lg bg-black object-contain" />
          }
        />
      )}
    </ToolWorkspace>
  );
}
