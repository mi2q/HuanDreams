export const AFFECTION_STAGES = [
  { min: 0, max: 99, title: '熟人' },
  { min: 100, max: 299, title: '朋友' },
  { min: 300, max: 599, title: '心動' },
  { min: 600, max: 999, title: '曖昧' },
  { min: 1000, max: 1999, title: '戀人' },
  { min: 2000, max: Infinity, title: '靈魂伴侶' },
];

export function affectionStage(affection: number) {
  return AFFECTION_STAGES.find((s) => affection >= s.min && affection <= s.max) ?? AFFECTION_STAGES[0];
}

/** Progress within current stage, 0..1 */
export function stageProgress(affection: number): number {
  const stage = affectionStage(affection);
  if (stage.max === Infinity) return 1;
  return (affection - stage.min) / (stage.max - stage.min + 1);
}

export function daysKnown(acquaintanceDate: string | null): number {
  if (!acquaintanceDate) return 0;
  const start = new Date(`${acquaintanceDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000));
}

export function formatAffection(affection: number): string {
  return affection >= 2000 ? `${affection}` : `${affection} / ${affectionStage(affection).max + 1}`;
}
