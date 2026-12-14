// Slice 3 (docs/48): the child's first name for the phone's own voice, set by the screen that reads an answer. Kept apart
// from lineVoice so a screen can set it without loading the voice. [CHILD] becomes the name only on the phone; the server
// voice reads the words with it taken out.
let spokenName: string | null = null;

export function setSpokenName(name: string | null) {
  spokenName = name;
}

export const currentSpokenName = () => spokenName;
