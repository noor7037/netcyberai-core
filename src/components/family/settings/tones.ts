// The calm accent of a settings group (2026-12-16 redesign): the lesson tints and their deep accents, written out in
// full so Tailwind finds every class. A group is told apart by its icon and its title as well as by its colour.
export type SettingsTone = 'sky' | 'lilac' | 'mint' | 'butter' | 'blush' | 'plain';

export const TONES: Record<SettingsTone, { tile: string; solid: string; wash: string; text: string }> = {
  sky: { tile: 'bg-lesson-sky text-lesson-sky-deep', solid: 'bg-lesson-sky-deep', wash: 'bg-lesson-sky/40', text: 'text-lesson-sky-deep' },
  lilac: { tile: 'bg-lesson-lilac text-lesson-lilac-deep', solid: 'bg-lesson-lilac-deep', wash: 'bg-lesson-lilac/40', text: 'text-lesson-lilac-deep' },
  mint: { tile: 'bg-lesson-mint text-lesson-mint-deep', solid: 'bg-lesson-mint-deep', wash: 'bg-lesson-mint/40', text: 'text-lesson-mint-deep' },
  butter: { tile: 'bg-lesson-butter text-lesson-butter-deep', solid: 'bg-lesson-butter-deep', wash: 'bg-lesson-butter/40', text: 'text-lesson-butter-deep' },
  blush: { tile: 'bg-lesson-blush text-lesson-blush-deep', solid: 'bg-lesson-blush-deep', wash: 'bg-lesson-blush/40', text: 'text-lesson-blush-deep' },
  plain: { tile: 'bg-off-white text-ink', solid: 'bg-ink', wash: 'bg-off-white', text: 'text-ink' },
};

// Layers alternate between white and the group's own light wash.
export const layerShade = (tone: SettingsTone, index: number) => (index % 2 === 0 ? 'bg-white' : TONES[tone].wash);
