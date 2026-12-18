export function buildHarmonicSignature({ handle = 'anon', preset = 'santa', bassAvg = 0.5, midsAvg = 0.5, highsAvg = 0.5, tuningHz = 432 }) {
  return {
    app: 'bookface-dancedate',
    handle,
    preset,
    tuningHz,
    vector: [+bassAvg.toFixed(3), +midsAvg.toFixed(3), +highsAvg.toFixed(3)],
    createdAt: new Date().toISOString()
  };
}

export function scoreHarmonicMatch(a, b) {
  if (!a?.vector || !b?.vector) return 0;
  const d = Math.hypot(
    a.vector[0] - b.vector[0],
    a.vector[1] - b.vector[1],
    a.vector[2] - b.vector[2]
  );
  return Math.max(0, Math.min(100, Math.round((1 - d / 1.732) * 100)));
}
