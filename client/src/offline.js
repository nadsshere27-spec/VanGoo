// The driver's last list (today and tomorrow only), kept for when the internet drops
const KEY = 'vangoo-driver';

export const keepList = (user, data) => { try { localStorage.setItem(KEY, JSON.stringify({ user, data })); } catch { /* storage full or blocked */ } };
export const clearList = () => { try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ } };

export function lastList(user) {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.user !== user) return null;
    // Trips of past days are not shown again
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Karachi' });
    return { ...saved.data, items: saved.data.items.filter((trip) => trip.date >= today) };
  } catch {
    return null;
  }
}
