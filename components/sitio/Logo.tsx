// Logo provisorio del boceto, hasta que llegue el archivo original.
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#E9DFD0" />
      <path
        d="M16 46c-6-8-6-20 1-28"
        fill="none"
        stroke="#92947A"
        strokeWidth="1.2"
      />
      <path
        d="M48 46c6-8 6-20-1-28"
        fill="none"
        stroke="#92947A"
        strokeWidth="1.2"
      />
      <g fill="#92947A">
        <ellipse
          cx="13"
          cy="26"
          rx="1.6"
          ry="3.4"
          transform="rotate(-25 13 26)"
        />
        <ellipse
          cx="12"
          cy="34"
          rx="1.6"
          ry="3.4"
          transform="rotate(-10 12 34)"
        />
        <ellipse
          cx="51"
          cy="26"
          rx="1.6"
          ry="3.4"
          transform="rotate(25 51 26)"
        />
        <ellipse
          cx="52"
          cy="34"
          rx="1.6"
          ry="3.4"
          transform="rotate(10 52 34)"
        />
      </g>
      <g fill="#a493c0">
        <circle cx="17" cy="16" r="1.4" />
        <circle cx="15" cy="20" r="1.4" />
        <circle cx="19" cy="12" r="1.3" />
      </g>
      <text
        x="25"
        y="33"
        fontFamily="var(--fuente-titulo), serif"
        fontSize="15"
        fill="#72513F"
      >
        B
      </text>
      <text
        x="31"
        y="44"
        fontFamily="var(--fuente-titulo), serif"
        fontSize="15"
        fill="#72513F"
      >
        A
      </text>
    </svg>
  );
}

// La vela del boceto, para el candelario y las cajas.
export function VelaDibujo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 70" className={className} aria-hidden="true">
      <rect
        x="10"
        y="22"
        width="40"
        height="44"
        rx="5"
        fill="currentColor"
        opacity=".16"
      />
      <rect
        x="10"
        y="22"
        width="40"
        height="44"
        rx="5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <rect
        x="12"
        y="40"
        width="36"
        height="15"
        fill="currentColor"
        opacity=".22"
      />
      <g transform="translate(30 20)">
        <ellipse rx="9" ry="3.4" fill="#D8BFC0" />
        <ellipse rx="3.4" ry="9" transform="rotate(30)" fill="#D8BFC0" />
        <ellipse rx="3.4" ry="9" transform="rotate(-30)" fill="#D8BFC0" />
        <ellipse rx="3.4" ry="9" transform="rotate(90)" fill="#cfa9ab" />
        <circle r="2.6" fill="#F6F1E9" />
      </g>
    </svg>
  );
}
