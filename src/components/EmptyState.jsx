import { ScaleIcon } from './Icons.jsx';

/** Shown after goal setup but before the first weigh-in. */
export function EmptyState({ onAdd }) {
  return (
    <section className="card empty-state">
      <svg className="empty-ghost" viewBox="0 0 280 90" aria-hidden>
        <defs>
          <linearGradient id="ghostGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#22d3ee" stopOpacity="0.7" />
            <stop offset="1" stopColor="#34d399" stopOpacity="0.7" />
          </linearGradient>
        </defs>
        <path
          d="M10 22 C 60 26, 80 44, 130 50 S 230 66, 270 74"
          fill="none"
          stroke="url(#ghostGrad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="1 8"
        />
        <circle cx="10" cy="22" r="4" fill="#22d3ee" />
        <circle cx="270" cy="74" r="5" fill="none" stroke="#fb7185" strokeWidth="2.5" />
      </svg>
      <div className="empty-icon">
        <ScaleIcon width={28} height={28} />
      </div>
      <h3>No weigh-ins yet</h3>
      <p>Step on the scale and log your first weight — that single dot becomes your story.</p>
      <button type="button" className="btn-primary" onClick={onAdd}>
        Log my first weigh-in
      </button>
    </section>
  );
}
