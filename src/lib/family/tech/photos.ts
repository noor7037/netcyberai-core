// Real photographs of the Tech Lab objects (C559): free-licence pictures from Wikimedia Commons, each credited as its
// licence requires. Keyed by the object id in ./objects.ts; an object with no entry shows its drawing only.
export type TechPhoto = {
  file: string; // under /family/tech/photos/
  title: string; // the Commons file title
  author: string; // as the licence asks to credit them (plain text)
  licence: string; // e.g. "CC BY-SA 4.0", "CC0", "Public domain"
  licenceUrl: string;
  sourceUrl: string; // the Commons file page
  width: number;
  height: number;
};

export const TECH_PHOTOS: Record<string, TechPhoto> = {};
