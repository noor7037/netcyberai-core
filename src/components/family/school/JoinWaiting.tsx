'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { waitingJoinCode } from './join-code';

// On the app's home: a parent who opened the school's link and has signed in since goes on to connect (C689).
export function JoinWaiting() {
  const router = useRouter();
  useEffect(() => {
    if (waitingJoinCode()) router.replace('/family/join');
  }, [router]);
  return null;
}
