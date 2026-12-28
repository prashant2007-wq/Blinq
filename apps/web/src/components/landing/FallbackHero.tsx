/** Lightweight static glass prism visual rendered on reduced-motion or low-power devices. */
export function FallbackHero() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <img
        src="/images/hero-fallback.svg"
        alt=""
        className="h-full w-full object-cover opacity-80"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07070F]/30 via-transparent to-[#07070F]" />
    </div>
  );
}
