// Staff presence in the browser (C572). The place of the phone is read ONLY at a tap: the Attendance button, or
// signing out while checked in. Never in the background, never watched, never kept: the reading goes to the server in
// that one request and is gone. Nothing here stores it.

export type Place = { lat: number; lng: number; accuracyM: number; spoofed: boolean };
export type PlaceRead = { ok: true; place: Place } | { ok: false; why: 'denied' | 'unavailable' | 'timeout' };

// One reading, now. `maximumAge: 0`: never a remembered one.
export function readPlaceOnce(timeoutMs = 15000): Promise<PlaceRead> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve({ ok: false, why: 'unavailable' });
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ ok: true, place: { lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy, spoofed: false } }),
      (e) => resolve({ ok: false, why: e.code === e.PERMISSION_DENIED ? 'denied' : e.code === e.TIMEOUT ? 'timeout' : 'unavailable' }),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 }
    );
  });
}

// Whether the person is checked in and has not checked out (the button says so), so signing out knows to ask for the place.
let checkedIn = false;
export const setCheckedIn = (v: boolean) => {
  checkedIn = v;
};
export const isCheckedIn = () => checkedIn;

// For signing out: the place when checked in; `failed` when it was needed and could not be read. Signing out goes on
// either way: this only decides what is sent.
export async function placeForSignOut(): Promise<{ place: Place | null; failed: boolean }> {
  if (!checkedIn) return { place: null, failed: false };
  const read = await readPlaceOnce(8000);
  return read.ok ? { place: read.place, failed: false } : { place: null, failed: true };
}
