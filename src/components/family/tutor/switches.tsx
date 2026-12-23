'use client';

import { createContext, useContext, type ReactNode } from 'react';

// What Control → Apps has switched for the Tutor's parts that live inside answers (W16-B5), read once by the Family app's
// layout on every request and handed down, so any screen that draws an answer (Study's feed, the lesson page, the call's
// board) leaves out the drawing board and the simulations while `tutor_board` is off. The answer's words are unchanged.
// A screen drawn outside the layout keeps the default: on (the module is on until Control says otherwise).
// Slice 3 (docs/48): `childName`, the first name of the child this page is for (the page already shows it). The tutor's
// answer says [CHILD] where it addresses the learner; the phone puts this name there just before it shows or speaks the
// words (src/lib/family/name-token.ts). The name never goes to the AI provider or the server voice.
// `phoneHear`: Control's `phone_hear` (Slice 3): the phone's own speech recognizer first, in the Android shell (off by default).
const Switches = createContext<{ board: boolean; childName: string | null; phoneHear: boolean }>({ board: true, childName: null, phoneHear: false });

export function TutorSwitches({ board, childName = null, phoneHear = false, children }: { board: boolean; childName?: string | null; phoneHear?: boolean; children: ReactNode }) {
  return <Switches.Provider value={{ board, childName, phoneHear }}>{children}</Switches.Provider>;
}

export const useTutorBoard = () => useContext(Switches).board;
export const useChildName = () => useContext(Switches).childName;
export const usePhoneHear = () => useContext(Switches).phoneHear;
