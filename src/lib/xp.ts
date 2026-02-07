export function xpForLevel(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.5));
}

export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let i = 1; i < level; i++) {
    total += xpForLevel(i);
  }
  return total;
}

export function getLevelFromXp(totalXp: number): { level: number; currentXp: number; nextLevelXp: number; progress: number } {
  let level = 1;
  let remaining = totalXp;

  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level++;
  }

  const nextLevelXp = xpForLevel(level);
  const progress = nextLevelXp > 0 ? (remaining / nextLevelXp) * 100 : 0;

  return { level, currentXp: remaining, nextLevelXp, progress };
}
