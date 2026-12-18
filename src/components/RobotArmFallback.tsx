/** Static line drawing of the robotic arm, shown when WebGL is unavailable. */
export function RobotArmFallback() {
  return (
    <svg
      viewBox="0 0 240 300"
      className="mx-auto h-full max-h-[420px] w-auto"
      role="img"
      aria-label="Illustration of a robotic arm with a camera and gripper"
    >
      <g fill="none" stroke="var(--text-muted)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="110" cy="270" rx="70" ry="14" />
        <path d="M110 256 V214" />
        <path d="M110 200 L140 120" />
        <path d="M140 120 L196 78" />
      </g>
      <g fill="var(--bg-elevated)" stroke="var(--accent)" strokeWidth="5">
        <circle cx="110" cy="206" r="16" />
        <circle cx="140" cy="118" r="13" />
        <rect x="190" y="58" width="34" height="24" rx="5" />
      </g>
      <g stroke="var(--accent)" strokeWidth="5" strokeLinecap="round">
        <path d="M200 84 L196 104" />
        <path d="M214 84 L218 104" />
      </g>
    </svg>
  )
}
