// A sentence with one name in it (an assistant's own name, or the [CHILD] token): the name is data, not a word of the
// app, so it is marked as such (data-host) and is never translated.
export function Named({ text, name, slot = '{client}' }: { text: string; name: string; slot?: string }) {
  const at = text.indexOf(slot);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span data-host>{name}</span>
      {text.slice(at + slot.length)}
    </>
  );
}
