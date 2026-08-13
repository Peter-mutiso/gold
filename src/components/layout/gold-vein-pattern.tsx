/** Subtle decorative mineral-vein pattern for the auth brand panel. Pure inline SVG — no external imagery. */
export function GoldVeinPattern({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 400 600"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M-20 80 C 60 120, 90 40, 160 90 S 260 180, 340 120 S 440 60, 500 110"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.35"
      />
      <path
        d="M-20 220 C 70 260, 120 190, 190 230 S 300 320, 380 260 S 470 210, 520 250"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.25"
      />
      <path
        d="M-20 360 C 50 400, 130 330, 200 380 S 290 460, 370 400 S 460 350, 520 390"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.3"
      />
      <path
        d="M-20 500 C 60 540, 110 470, 180 510 S 280 590, 360 530"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.2"
      />
      {[
        [70, 95],
        [230, 200],
        [150, 340],
        [320, 380],
        [90, 470],
        [280, 520],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.5" fill="currentColor" opacity="0.4" />
      ))}
    </svg>
  );
}
