// Night stars that shift gently with the mouse; dark mode only (see auth.css)
import { useEffect, useRef } from 'react';

// Fixed positions, so the stars never jump between screens
const stars = Array.from({ length: 45 }, (_, i) => ({ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 97}%` }));

export default function Stars() {
  const sky = useRef(null);
  useEffect(() => {
    // Sets two numbers from -1 to 1; CSS does the smooth movement
    const move = (e) => {
      if (e.pointerType !== 'mouse') return;
      sky.current.style.setProperty('--x', (e.clientX / innerWidth) * 2 - 1);
      sky.current.style.setProperty('--y', (e.clientY / innerHeight) * 2 - 1);
    };
    addEventListener('pointermove', move);
    return () => removeEventListener('pointermove', move);
  }, []);

  return (
    <div className="sky" ref={sky} aria-hidden="true">
      {[0, 1, 2].map((layer) => (
        <div key={layer}>{stars.filter((_, i) => i % 3 === layer).map((s, i) => <i key={i} style={s} />)}</div>
      ))}
    </div>
  );
}
