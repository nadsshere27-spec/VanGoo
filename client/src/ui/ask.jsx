// In-app confirm sheet, used instead of the browser's confirm and prompt popups
import { createRoot } from 'react-dom/client';
import './ask.css';

// Resolves false on cancel, true on confirm, or the typed text when a reason is asked
export function ask(question, { reason = false } = {}) {
  const [yes, no, why] = document.documentElement.lang === 'ur' ? ['تصدیق کریں', 'منسوخ', 'وجہ'] : ['Confirm', 'Cancel', 'Reason'];
  return new Promise((resolve) => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const done = (answer) => { root.unmount(); host.remove(); resolve(answer); };
    root.render(
      <div className="ask" onClick={(e) => e.target === e.currentTarget && done(false)} onKeyDown={(e) => e.key === 'Escape' && done(false)}>
        <form role="alertdialog" aria-modal="true" aria-label={question}
          onSubmit={(e) => { e.preventDefault(); done(reason ? e.target.elements.why.value : true); }}>
          <h2>{question}</h2>
          {reason && <label>{why}<input name="why" maxLength="200" autoFocus /></label>}
          <div>
            <button type="button" onClick={() => done(false)}>{no}</button>
            <button className="yes" autoFocus={!reason}>{yes}</button>
          </div>
        </form>
      </div>,
    );
  });
}
