'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/family/ui/Button';
import { forgetJoinCode } from './join-code';

// The way on without connecting (C689): it forgets the waiting link, so the app's home does not come back to it. The
// school's message still holds the link for later.
export function JoinLater({ label, main = false }: { label: string; main?: boolean }) {
  const router = useRouter();
  return (
    <Button
      variant={main ? 'primary' : 'outline'}
      className="w-full"
      data-join-later
      onClick={() => {
        forgetJoinCode();
        router.push('/family');
      }}
    >
      {label}
    </Button>
  );
}
