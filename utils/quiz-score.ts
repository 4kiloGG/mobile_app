/** Rounded down, so a score just under the pass mark never looks as if it reached it. */
export function scorePercent(score: number, maxScore: number): number {
  return maxScore > 0 ? Math.floor((score * 100) / maxScore) : 0;
}

/** "3 of 5 (60%)" */
export function formatScore(score: number, maxScore: number): string {
  return maxScore > 0 ? `${score} of ${maxScore} (${scorePercent(score, maxScore)}%)` : `${score} of ${maxScore}`;
}

/** "Pass mark: 60% (3 of 5 points)"; the points are the fewest that pass. */
export function formatPassMark(percent: number, totalPoints: number): string {
  if (percent <= 0) return 'No pass mark';
  if (totalPoints <= 0) return `Pass mark: ${percent}%`;
  return `Pass mark: ${percent}% (${Math.ceil((percent * totalPoints) / 100)} of ${totalPoints} points)`;
}
