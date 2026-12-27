/**
 * Лёгкие GPU-ускоренные живые обои (глубокий сине-голубой переливающийся градиент).
 * Не используют тяжёлое видео, не замедляют загрузку и автоматически отключают анимацию
 * при `prefers-reduced-motion: reduce`.
 */
export function LiveWallpaper() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#040812]"
    >
      {/* Flowing deep royal blue orb */}
      <div
        className="void-aurora-orb void-aurora-1 absolute -top-[20%] -left-[12%] h-[78vh] w-[78vw] rounded-full"
        style={{
          background:
            'radial-gradient(circle at center, rgba(0, 88, 224, 0.58) 0%, rgba(0, 52, 148, 0.34) 42%, rgba(4, 14, 38, 0) 72%)',
        }}
      />

      {/* Flowing bright azure / cyan orb */}
      <div
        className="void-aurora-orb void-aurora-2 absolute -top-[10%] -right-[14%] h-[82vh] w-[74vw] rounded-full"
        style={{
          background:
            'radial-gradient(circle at center, rgba(0, 174, 240, 0.52) 0%, rgba(0, 119, 214, 0.30) 40%, rgba(4, 14, 38, 0) 72%)',
        }}
      />

      {/* Deep cobalt lower wave */}
      <div
        className="void-aurora-orb void-aurora-3 absolute -bottom-[24%] left-[12%] h-[76vh] w-[82vw] rounded-full"
        style={{
          background:
            'radial-gradient(circle at center, rgba(0, 132, 232, 0.44) 0%, rgba(0, 62, 168, 0.26) 44%, rgba(4, 12, 32, 0) 74%)',
        }}
      />

      {/* Subtle electric highlight drifting diagonally */}
      <div
        className="void-aurora-orb void-aurora-4 absolute top-[28%] left-[32%] h-[56vh] w-[56vw] rounded-full"
        style={{
          background:
            'radial-gradient(circle at center, rgba(46, 196, 255, 0.26) 0%, rgba(16, 102, 224, 0.14) 45%, rgba(4, 12, 32, 0) 72%)',
        }}
      />

      {/* Soft dark readability veil so text and obsidian cards stay razor sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(6, 10, 20, 0.28) 0%, rgba(6, 9, 16, 0.58) 65%, rgba(6, 8, 12, 0.76) 100%)',
        }}
      />
    </div>
  );
}
