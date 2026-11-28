export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        viewBox="0 0 64 64"
        className={compact ? 'h-8 w-8 shrink-0' : 'h-10 w-10 shrink-0'}
        aria-hidden="true"
      >
        {/* Tilted document / newspaper page behind lens */}
        <g transform="rotate(-10 28 30)">
          <rect x="8" y="6" width="34" height="44" rx="4" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="13" y="13" width="16" height="4" rx="1.5" fill="#CBD5E1" />
          <rect x="13" y="21" width="22" height="2.5" rx="1" fill="#CBD5E1" />
          <rect x="13" y="27" width="18" height="2.5" rx="1" fill="#CBD5E1" />
        </g>

        {/* Magnifying glass handle */}
        <line
          x1="41"
          y1="42"
          x2="55"
          y2="56"
          className="stroke-[#0F172A] dark:stroke-[#F8FAFC]"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Magnifying glass outer rim */}
        <circle cx="30" cy="31" r="16.5" className="fill-white dark:fill-[#111827] stroke-[#0F172A] dark:stroke-[#F8FAFC]" strokeWidth="4.2" />

        {/* Orange camera aperture inside lens */}
        <circle cx="30" cy="31" r="12" fill="#EA580C" />
        <g stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round">
          <line x1="25" y1="22" x2="33" y2="27" />
          <line x1="36" y1="25" x2="33" y2="34" />
          <line x1="35" y1="38" x2="27" y2="35" />
          <line x1="24" y1="36" x2="27" y2="28" />
          <line x1="30" y1="20" x2="36" y2="30" />
          <line x1="22" y1="30" x2="30" y2="41" />
        </g>
        <circle cx="30" cy="31" r="2.8" fill="#EA580C" stroke="#FFFFFF" strokeWidth="1.4" />
      </svg>

      <div>
        <span
          className={`editorial-heading block font-bold tracking-tight leading-none ${
            compact ? 'text-lg' : 'text-xl'
          }`}
        >
          <span className="text-[#0F172A]">The Daily </span>
          <span className="text-[#EA580C]">Lens</span>
        </span>
        <span className="hidden sm:block text-[9.5px] font-semibold tracking-wider text-slate-500 uppercase leading-tight mt-0.5">
          Current Affairs &amp; Exam Notes
        </span>
      </div>
    </div>
  );
}
