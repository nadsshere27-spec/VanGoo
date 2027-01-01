// Quiet scenery behind the login card: sky, route, city and a passing van (drawn in code, no images)
import { House, GraduationCap } from '@phosphor-icons/react';
import { Skyline } from './PhoneScene.jsx';

export default function LoginScene({ t }) {
  return (
    <div className="scenery" aria-hidden="true">
      <i className="sun" />
      <i className="cloud" /><i className="cloud" /><i className="cloud" />
      {/* Dashed route from home, behind the card, to the university */}
      <svg className="path" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M12 62C22 20 34 80 50 48S78 14 88 40" />
      </svg>
      <div className="far"><Skyline /></div>
      <div className="near"><Skyline /></div>
      <span className="stop from"><House weight="duotone" /><b>{t.routeHome}</b></span>
      <span className="stop to"><GraduationCap weight="duotone" /><b>{t.routeUni}</b></span>
      <div className="lane" />
      <svg className="drive" viewBox="0 0 120 60">
        <path d="M4 14Q4 6 12 6H84Q92 6 97 13L114 36V46Q114 50 110 50H8Q4 50 4 46Z" fill="#F4B72B" stroke="#0F2A31" strokeWidth="3" />
        <path d="M14 13h18v16H14zM38 13h18v16H38zM62 13h18v16H62zM86 14l14 16H86z" fill="#FFF6E4" stroke="#0F2A31" strokeWidth="2" />
        <path d="M5 38h108v6H5z" fill="#87D9B5" />
        <g fill="#0F2A31" stroke="#FFF6E4" strokeWidth="2"><circle cx="28" cy="50" r="8" /><circle cx="90" cy="50" r="8" /></g>
      </svg>
    </div>
  );
}
