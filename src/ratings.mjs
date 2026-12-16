export function stars(shots, par, hearts) {
  if (shots <= par && hearts === 3) return 3;
  return shots <= par + 2 ? 2 : 1;
}
export function record(level, rating) {
  try {
    const key = "chalkCannons.best." + level;
    const best = Math.max(Number(localStorage.getItem(key)) || 0, rating);
    if (rating) localStorage.setItem(key, String(best));
    return best;
  } catch {
    return rating;
  }
}
