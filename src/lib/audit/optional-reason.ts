// C685: the founder's own changes in Control no longer insist on a typed reason (the founder is one person, and who
// changed what, from what to what and when is recorded anyway). What is typed is kept as before; with nothing typed, or
// too little to say anything, the record says so in plain words. A reason another person reads, or that decides money
// or a child's record (viewing as a school, a reversed receipt, a corrected attendance), is still asked for where it is.
export const NO_REASON = 'No reason given';

// null only for a reason longer than its record can hold.
export function optionalReason(raw: unknown, max: number): string | null {
  const reason = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
  if (reason.length < 3) return NO_REASON;
  return reason.length <= max ? reason : null;
}
