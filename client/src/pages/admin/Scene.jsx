// Decorative road from Sheikhupura (homes) to Lahore (campus) with a driving van
export default function Scene() {
  return (
    <div className="scene" aria-hidden="true">
      {['one', 'two', 'three'].map((n) => <i key={n} className={`cloud ${n}`} />)}
      <svg className="town homes" viewBox="0 0 160 70">
        <path d="M5 70V42L28 24L51 42V70ZM60 70V48L80 32L100 48V70ZM110 70V36L135 16L160 36V70Z" />
      </svg>
      <svg className="town campus" viewBox="0 0 160 70">
        <path d="M5 70V30H35V70ZM45 70V24Q80-14 115 24V70ZM125 70V38H155V70Z" />
      </svg>
      <div className="lane" />
      <svg className="bus" viewBox="0 0 120 70">
        <path d="M6 10H82Q92 10 98 20L113 40V56H6Z" fill="#F4B72B" stroke="#0F2A31" strokeWidth="3" />
        <path d="M14 18H34V34H14ZM40 18H60V34H40ZM66 18H82L94 34H66Z" fill="#FFF6E4" stroke="#0F2A31" strokeWidth="2" />
        <path d="M6 40H113V48H6Z" fill="#E94A82" />
        {[30, 90].map((x) => (
          <g key={x} className="wheel">
            <circle cx={x} cy="56" r="11" fill="#0F2A31" stroke="#FFF6E4" strokeWidth="2" />
            <path d={`M${x - 8} 56H${x + 8}M${x} 48V64`} stroke="#FFF6E4" strokeWidth="2" />
          </g>
        ))}
      </svg>
    </div>
  );
}
