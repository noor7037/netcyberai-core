// What the teacher app preview can share with another phone preview (Decision Log C84): it reads this state and reports
// what it does as a LinkEvent. Example data: nothing is sent anywhere.

export type Channel = 'attendance' | 'homework' | 'pulse' | 'marks' | 'ptm' | 'messages';

export interface LinkState {
  // Teacher to parent.
  att: 'absent' | 'present' | null;
  hw: string | null;
  pulse: string | null;
  marks: { mark: number; best: number } | null;
  ptm: boolean;
  reply: boolean;
  // Parent to teacher.
  leave: boolean;
  hwDone: boolean;
  pulseReply: string | null;
  ack: boolean;
  ptmConfirm: boolean;
  thanks: boolean;
}

export type Side = 'teacher' | 'parent';

export interface LinkEvent {
  from: Side;
  channel: Channel;
  patch: Partial<LinkState>;
  text: string;
}

export type TeacherAction = 'attendance' | 'homework' | 'pulse' | 'marks' | 'ptm' | 'reply';

// A request from the simulation to an app: open a screen, do an action,
// or both. A new id means a new request.
export interface LinkCommand<A> {
  id: number;
  view?: Channel;
  act?: A;
}

export interface AppLink<A> {
  state: LinkState;
  emit: (e: LinkEvent) => void;
  command: LinkCommand<A> | null;
  // The latest event from either side, so the other app can announce it.
  last: (LinkEvent & { id: number }) | null;
}

// The child both apps are about: in the teacher's class 6-A roster.
export const LINK_CHILD = 'Aarav S.';
export const LINK_HOMEWORK = 'Fractions worksheet 3';
export const LINK_LEAVE_NOTE = 'Aarav has a fever. He will be back tomorrow.';
export const LINK_THANKS = 'Thank you, ma’am! We will practise it together tonight.';
