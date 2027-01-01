// The person behind SchoolingRoot on the About page. Empty until a real name and a real photo are added: the page shows
// nothing in its place, never a made-up person or a stock picture.
export interface Founder {
  name: string;
  role: string;
  // A file under public/, square.
  photo: string;
  // One or two sentences in the founder's own words.
  words: string;
}

export const founder: Founder | null = null;
