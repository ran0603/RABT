'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Settings now live on the Me tab. Old links and bookmarks land there. */
export default function SettingsPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/#me');
  }, [router]);
  return <div className="min-h-screen bg-paper" />;
}
