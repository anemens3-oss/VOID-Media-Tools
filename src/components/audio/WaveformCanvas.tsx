interface WaveformCanvasProps {
  peaks: number[];
  duration: number;
  startSec?: number;
  endSec?: number;
  playheadSec?: number;
  onSeek?: (timeSec: number) => void;
  height?: number;
}

export function WaveformCanvas({
  peaks,
  duration,
  startSec = 0,
  endSec,
  playheadSec,
  onSeek,
  height = 112,
}: WaveformCanvasProps) {
  const effectiveEnd = endSec ?? duration;
  const startRatio = duration > 0 ? startSec / duration : 0;
  const endRatio = duration > 0 ? effectiveEnd / duration : 1;
  const playRatio = playheadSec !== undefined && duration > 0 ? playheadSec / duration : null;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(pct * duration);
  };

  return (
    <div
      onClick={handleClick}
      style={{ height }}
      className={`relative flex w-full items-center gap-[2px] overflow-hidden rounded-xl border border-[#1E242E] bg-[#08090B] px-3 ${
        onSeek ? 'cursor-pointer' : ''
      }`}
    >
      {/* Selected region background */}
      {duration > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 border-x border-[#4C8DFF]/65 bg-[#4C8DFF]/[0.07]"
          style={{
            left: `${startRatio * 100}%`,
            width: `${Math.max(0, (endRatio - startRatio) * 100)}%`,
          }}
        />
      )}

      {peaks.map((peak, i) => {
        const barPos = i / Math.max(1, peaks.length - 1);
        const inside = barPos >= startRatio && barPos <= endRatio;
        return (
          <div
            key={i}
            className="relative z-10 flex-1 rounded-full transition-colors duration-100"
            style={{
              height: `${Math.max(10, Math.round(peak * 82))}%`,
              backgroundColor: inside ? '#4C8DFF' : '#2C3544',
              opacity: inside ? 0.92 : 0.65,
            }}
          />
        );
      })}

      {/* Playhead */}
      {playRatio !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-20 w-[2px] bg-[#F4F6F8] shadow-[0_0_8px_rgba(244,246,248,0.6)]"
          style={{ left: `${playRatio * 100}%` }}
        />
      )}
    </div>
  );
}
