export function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[520px] aspect-square select-none" aria-hidden="true">
      {/* Subtle atmospheric blue bloom behind the obsidian aperture */}
      <div
        className="absolute inset-8 rounded-full animate-void-glow"
        style={{
          background:
            'radial-gradient(circle, rgba(76, 141, 255, 0.22) 0%, rgba(76, 141, 255, 0.05) 42%, transparent 70%)',
          filter: 'blur(24px)',
        }}
      />

      {/* Precision concentric measurement rings */}
      <svg
        viewBox="0 0 460 460"
        fill="none"
        className="absolute inset-0 h-full w-full"
      >
        <circle cx="230" cy="230" r="205" stroke="#1E242E" strokeWidth="1" strokeDasharray="3 7" />
        <circle cx="230" cy="230" r="165" stroke="#252B34" strokeWidth="1" opacity="0.65" />
        <circle cx="230" cy="230" r="118" stroke="#252B34" strokeWidth="1" />
        {/* Rotating subtle orbital arc */}
        <g className="animate-void-spin-slow" style={{ transformOrigin: '230px 230px' }}>
          <path
            d="M230 65 A165 165 0 0 1 384 170"
            stroke="url(#void-arc-grad)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="384" cy="170" r="3" fill="#4C8DFF" />
        </g>
        <defs>
          <linearGradient id="void-arc-grad" x1="230" y1="65" x2="384" y2="170" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4C8DFF" stopOpacity="0" />
            <stop offset="0.6" stopColor="#4C8DFF" stopOpacity="0.6" />
            <stop offset="1" stopColor="#4C8DFF" />
          </linearGradient>
        </defs>
      </svg>

      {/* Central Black Obsidian Aperture Core */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-44 w-44 sm:h-52 sm:w-52 items-center justify-center rounded-full border border-[#2C3544] bg-gradient-to-b from-[#161B24] via-[#0B0D11] to-[#08090B] shadow-[0_30px_90px_-15px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.03)_inset]">
        <div className="flex h-32 w-32 sm:h-36 sm:w-36 items-center justify-center rounded-full border border-[#252B34] bg-[#08090B] shadow-[0_0_40px_rgba(76,141,255,0.12)_inset]">
          <svg viewBox="0 0 100 100" fill="none" className="h-20 w-20 sm:h-24 sm:w-24">
            <circle cx="50" cy="50" r="34" stroke="#F4F6F8" strokeWidth="2.2" opacity="0.9" />
            <path d="M50 16 A34 34 0 0 1 84 50" stroke="#4C8DFF" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="50" cy="50" r="15" stroke="#C8D0DB" strokeWidth="1.4" opacity="0.7" />
            <circle cx="50" cy="50" r="4" fill="#F4F6F8" />
          </svg>
        </div>
      </div>

      {/* Floating Panel 1: Video frame (Top Left) */}
      <div className="absolute left-1 sm:left-3 top-10 sm:top-12 w-40 sm:w-44 rounded-xl border border-[#2A3240] bg-[#101318]/90 p-3 backdrop-blur-md shadow-[0_20px_50px_-18px_rgba(0,0,0,0.9)] animate-void-float">
        <div className="flex items-center justify-between text-[10px] font-[var(--font-mono)] text-[#969DA8]">
          <span>VIDEO</span>
          <span className="text-[#4C8DFF]">MP4 → WEBM</span>
        </div>
        <div className="mt-2.5 flex items-center gap-1">
          {[42, 68, 55, 80, 62, 46, 70, 52].map((h, i) => (
            <div key={i} className="h-6 flex-1 rounded-[2px] bg-[#181D26] overflow-hidden flex items-end">
              <div
                className="w-full bg-gradient-to-t from-[#4C8DFF]/45 to-[#C8D0DB]/50"
                style={{ height: `${h}%` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[9px] font-[var(--font-mono)] text-[#626B78]">
          <span>00:12.4</span>
          <span>1920×1080</span>
        </div>
      </div>

      {/* Floating Panel 2: Audio waveform (Bottom Left) */}
      <div
        className="absolute left-2 sm:left-6 bottom-8 sm:bottom-10 w-44 sm:w-48 rounded-xl border border-[#2A3240] bg-[#101318]/90 p-3 backdrop-blur-md shadow-[0_20px_50px_-18px_rgba(0,0,0,0.9)] animate-void-float"
        style={{ animationDelay: '-2.4s' }}
      >
        <div className="flex items-center justify-between text-[10px] font-[var(--font-mono)] text-[#969DA8]">
          <span>AUDIO</span>
          <span className="text-[#C8D0DB]">48 kHz</span>
        </div>
        <div className="mt-2.5 flex h-7 items-center gap-[3px]">
          {[18, 35, 58, 42, 86, 65, 95, 52, 74, 48, 30, 62, 44, 78, 50, 26, 40, 22].map((h, i) => (
            <span
              key={i}
              className="flex-1 rounded-full"
              style={{
                height: `${h}%`,
                background: i >= 4 && i <= 9 ? '#4C8DFF' : '#4C5666',
                opacity: i >= 4 && i <= 9 ? 0.9 : 0.65,
              }}
            />
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between text-[9px] font-[var(--font-mono)] text-[#626B78]">
          <span>WAV → MP3</span>
          <span>192 kbps</span>
        </div>
      </div>

      {/* Floating Panel 3: Image ratio spec (Right) */}
      <div
        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-36 sm:w-40 rounded-xl border border-[#2A3240] bg-[#101318]/90 p-3 backdrop-blur-md shadow-[0_20px_50px_-18px_rgba(0,0,0,0.9)] animate-void-float"
        style={{ animationDelay: '-4.2s' }}
      >
        <div className="flex items-center justify-between text-[10px] font-[var(--font-mono)] text-[#969DA8]">
          <span>IMAGE</span>
          <span className="text-[#6EE7B7]">-64%</span>
        </div>
        <div className="mt-2.5 relative h-14 rounded-lg border border-[#252B34] bg-[#0B0D11] overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(200,208,219,0.12) 0%, rgba(76,141,255,0.14) 55%, rgba(8,9,11,0.9) 100%)',
            }}
          />
          <div className="absolute inset-2 rounded border border-dashed border-[#4C8DFF]/60 flex items-center justify-center">
            <span className="font-[var(--font-mono)] text-[9px] text-[#C8D0DB]/90 tracking-wider">
              16:9
            </span>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between text-[9px] font-[var(--font-mono)] text-[#626B78]">
          <span>PNG → WEBP</span>
          <span>Q84</span>
        </div>
      </div>
    </div>
  );
}
