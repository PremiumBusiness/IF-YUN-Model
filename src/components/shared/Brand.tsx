export function Brand() {
  return (
    <div className="brand" aria-label="IF-YUN Model">
      <span className="brand-icon">
        <svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
          <g
            fill="none"
            stroke="#ffa26e"
            strokeWidth="3.1"
            strokeLinejoin="round"
          >
            <path d="M13 16h10v16h10" />
            <rect x="7" y="11" width="10" height="10" rx="2" />
            <path d="m33 25 7 7-7 7-7-7z" />
          </g>
        </svg>
      </span>
      <span className="wordmark" dir="ltr">
        IF-YUN <em>Model</em>
      </span>
    </div>
  )
}
export function Blueprint() {
  return (
    <svg
      className="blueprint"
      viewBox="0 0 740 130"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="bp-grid"
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path d="M20 0H0V20" fill="none" stroke="#aac8d9" opacity=".13" />
        </pattern>
        <linearGradient id="bp-fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".26" stopColor="white" />
          <stop offset=".73" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="bp-mask">
          <path d="M0 0h740v130H0z" fill="url(#bp-fade)" />
        </mask>
      </defs>
      <g mask="url(#bp-mask)">
        <path d="M0 0h740v130H0z" fill="url(#bp-grid)" />
        <g fill="none" stroke="#829eb2" strokeWidth="1.2" opacity=".56">
          <path d="M-5 61h119q6 0 6-6V34q0-6 6-6h70m72 0h50q6 0 6 6v36q0 6 6 6h61m59 0h59q6 0 6-6V34q0-6 6-6h88m-207 72v16q0 6 6 6h112" />
          <rect x="196" y="15" width="73" height="26" rx="6" />
          <rect x="606" y="16" width="64" height="24" rx="12" />
          <rect x="513" y="113" width="38" height="18" rx="4" />
        </g>
        <path
          d="m420 51 29 25-29 25-29-25z"
          stroke="#ef9d6d"
          fill="#f7a46f"
          fillOpacity=".09"
          strokeWidth="1.4"
        />
        <g fill="#eaa77f">
          <circle cx="324" cy="51" r="2.4" />
          <circle cx="513" cy="54" r="2.4" />
        </g>
      </g>
    </svg>
  )
}
