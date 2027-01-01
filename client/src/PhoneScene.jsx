// Drawings for the phone front page: route line, skyline and a high-roof van with tall windows
const ink = '#0F2A31', pink = '#E94A82', mint = '#87D9B5', yellow = '#F4B72B', cream = '#FFF6E4';

export function Route({ t }) {
  return <div className="way"><i /><span>{t.routeHome}</span><hr /><i /><span>{t.routeUni}</span></div>;
}

export function Skyline() {
  return (
    <svg className="skyline" viewBox="0 0 390 150" aria-hidden="true">
      <path d="M0 150V80l26-22 26 22v24h22V52h40v52h24V62h6V44q30-48 66 0v18h6v42h24V30h40v74h20V72l28-24 28 24v26h34v52z" />
      <path fill={yellow} opacity=".7" d="M16 84h10v12H16zM84 62h8v10h-8zM100 62h8v10h-8zM176 66h10v14h-10zM204 66h10v14h-10zM274 42h8v10h-8zM290 42h8v10h-8zM340 78h10v12h-10z" />
    </svg>
  );
}

export function PhoneVan() {
  return (
    <svg className="van-tall" viewBox="0 0 390 328" aria-hidden="true">
      <rect x="44" y="40" width="262" height="18" rx="9" fill="#FFC2D4" stroke={ink} strokeWidth="4" />
      <path d="M10 82Q10 62 30 62H316Q336 62 346 78L374 140Q382 158 382 178V278Q382 296 364 296H28Q10 296 10 278Z" fill={yellow} stroke={ink} strokeWidth="5" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M${22 + i * 24} 64a12 12 0 0 0 24 0z`} fill={i % 2 ? mint : pink} stroke={ink} strokeWidth="2" />
      ))}
      <path d="M320 98H336L366 170H320Z" fill={mint} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      <rect x="12" y="238" width="368" height="28" fill={pink} stroke={ink} strokeWidth="3" />
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i} transform={`translate(${34 + i * 52} 252)`}>
          <path d="M0 -10L14 0L0 10L-14 0Z" fill={yellow} stroke={ink} strokeWidth="2" />
          {i < 6 && <circle cx="26" r="5" fill={cream} />}
        </g>
      ))}
      <rect x="12" y="266" width="368" height="12" fill={mint} stroke={ink} strokeWidth="3" />
      <rect x="368" y="198" width="14" height="24" rx="6" fill={cream} stroke={ink} strokeWidth="3" />
      {[86, 304].map((x) => (
        <g key={x}><circle cx={x} cy="296" r="27" fill={ink} stroke={cream} strokeWidth="4" /><circle cx={x} cy="296" r="9" fill={cream} /></g>
      ))}
      {/* Headlight and tail light, dark mode only */}
      <g className="night">
        <linearGradient id="phone-beam">
          <stop offset="0" stopColor="#FFE08A" stopOpacity=".7" />
          <stop offset="1" stopColor="#FFE08A" stopOpacity="0" />
        </linearGradient>
        <path d="M382 204L470 180V260L382 220Z" fill="url(#phone-beam)" />
        <rect x="8" y="196" width="8" height="18" rx="3" fill="#FF4D6D" />
      </g>
    </svg>
  );
}
