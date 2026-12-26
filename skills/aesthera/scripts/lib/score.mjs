// The weighted quality score, with limits so that a pretty but broken page cannot score well.
export const WEIGHTS = { originality: 15, typography: 15, layout: 15, hierarchy: 10, color: 10, consistency: 10, motion: 10, responsive: 5, accessibility: 5, performance: 5 };

export function score(ratings, report) {
  const rows = Object.entries(WEIGHTS).map(([name, weight]) => {
    const rating = ratings[name];
    if (typeof rating !== 'number' || rating < 0 || rating > 10) throw new Error(`"${name}" needs a rating from 0 to 10.`);
    return { name, weight, rating, points: (rating * weight) / 10 };
  });
  const raw = Math.round(rows.reduce((s, r) => s + r.points, 0)); const limits = [];
  const blockers = report?.counts?.blocker ?? 0;
  if (blockers) limits.push({ cap: 59, why: `${blockers} unfixed blocker${blockers > 1 ? 's' : ''} in the render report` });
  for (const key of ['accessibility', 'responsive']) if (ratings[key] < 5) limits.push({ cap: 69, why: `${key} is rated ${ratings[key]}` });
  const total = Math.min(raw, ...limits.map((l) => l.cap));
  const gain = [...rows].sort((a, b) => (10 - b.rating) * b.weight - (10 - a.rating) * a.weight).slice(0, 3).map((r) => r.name);
  return { rows, raw, total, limits: limits.filter((l) => l.cap < raw), gain, checked: Boolean(report) };
}
