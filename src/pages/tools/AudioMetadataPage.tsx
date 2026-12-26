import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { Button } from '@/components/ui/Button';
import { WaveformCanvas } from '@/components/audio/WaveformCanvas';
import { FILE_LIMITS, getExtension, validateFileSize } from '@/lib/files';
import { formatBitrate, formatBytes, formatDuration } from '@/lib/format';
import { decodeMediaAudio, extractPeaks, parseSimpleAudioTags } from '@/lib/audioEngine';
import { useSeo } from '@/lib/seo';

interface AudioMeta {
  fileName: string;
  size: number;
  mime: string;
  extension: string;
  duration: number;
  sampleRate: number;
  channels: number;
  bitrateBps: number;
  samples: number;
  tags: {
    title?: string;
    artist?: string;
    album?: string;
    year?: string;
    hasId3?: boolean;
  };
  peaks: number[];
}

export function AudioMetadataPage() {
  useSeo({
    title: 'Audio Metadata',
    description: 'Inspect duration, sample rate, channels, bitrate, ID3 tags, and waveform peaks locally.',
    canonicalPath: '/audio/metadata',
  });

  const [meta, setMeta] = useState<AudioMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (file: File) => {
    setError(null);
    const sizeErr = validateFileSize(file, FILE_LIMITS.AUDIO_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    setLoading(true);
    try {
      const [decoded, tags] = await Promise.all([
        decodeMediaAudio(file),
        parseSimpleAudioTags(file),
      ]);
      const bitrateBps = decoded.duration > 0 ? (file.size * 8) / decoded.duration : 0;
      setMeta({
        fileName: file.name,
        size: file.size,
        mime: file.type || 'Unknown',
        extension: getExtension(file.name).toUpperCase() || '—',
        duration: decoded.duration,
        sampleRate: decoded.sampleRate,
        channels: decoded.numberOfChannels,
        bitrateBps,
        samples: decoded.length,
        tags,
        peaks: extractPeaks(decoded, 120),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to inspect audio file.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolWorkspace
      category="audio"
      title="Audio Metadata"
      description="Inspect sample rate, channel layout, bitrate, duration, ID3 tags, and waveform profile locally."
      badge="Instant Local · Binary + Web Audio"
      error={error}
    >
      {!meta && !loading && (
        <UploadZone
          accept="audio/*"
          onFileSelect={handleSelect}
          title="Drop an audio file to inspect"
          formatsLabel="MP3, WAV, OGG, M4A, FLAC"
          maxSizeBytes={FILE_LIMITS.AUDIO_MAX}
        />
      )}

      {loading && <ProgressIndicator progress={50} indeterminate stage="Inspecting audio headers & waveform..." />}

      {meta && (
        <div className="space-y-6 animate-void-fade-up">
          <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-[var(--font-mono)] text-xs uppercase tracking-wider text-[#4C8DFF]">
                  {meta.extension} Audio
                </p>
                <h2 className="mt-1 truncate font-[var(--font-display)] text-xl font-medium text-[#F4F6F8]">
                  {meta.tags.title || meta.fileName}
                </h2>
                {(meta.tags.artist || meta.tags.album) && (
                  <p className="text-sm text-[#969DA8]">
                    {[meta.tags.artist, meta.tags.album, meta.tags.year].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setMeta(null)}
                iconLeft={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Inspect another
              </Button>
            </div>

            <WaveformCanvas peaks={meta.peaks} duration={meta.duration} height={116} />

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 pt-2">
              {[
                { label: 'Duration', value: formatDuration(meta.duration) },
                { label: 'File Size', value: formatBytes(meta.size) },
                { label: 'Avg. Bitrate', value: formatBitrate(meta.bitrateBps) },
                { label: 'Sample Rate', value: `${meta.sampleRate.toLocaleString()} Hz` },
                { label: 'Channels', value: meta.channels >= 2 ? `Stereo (${meta.channels})` : 'Mono (1)' },
                { label: 'Total Samples', value: meta.samples.toLocaleString() },
                { label: 'MIME Type', value: meta.mime },
                { label: 'ID3v2 Tags', value: meta.tags.hasId3 ? 'Detected' : 'None detected' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-[#1E242E] bg-[#0B0D10] p-3.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#626B78]">{item.label}</p>
                  <p className="mt-1 truncate font-[var(--font-mono)] text-xs text-[#F4F6F8]">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </ToolWorkspace>
  );
}
