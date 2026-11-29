// Real objects drawn accurately (C558): `"visual": "object:<id>"` shows public/family/tech/objects/<id>.svg with its parts;
// a beat's `focus` lights one part (its box, in percent of the picture). Drawings are original work in plain SVG.

import { PART_A } from './objects-a';
import { PART_B } from './objects-b';

export type ObjectLabel = { en: string; hi: string; hinglish: string };
export type ObjectPart = { id: string; label: ObjectLabel; box: [number, number, number, number] };
export type TechObject = { id: string; name: ObjectLabel; viewBox: [number, number]; parts: ObjectPart[] };

export const TECH_OBJECTS: Record<string, TechObject> = { ...PART_A, ...PART_B };
