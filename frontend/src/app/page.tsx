'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import HomeApp from '@/components/HomeApp';
import { getToken, getStoredUser, UserSession } from '@/lib/api';

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = getToken();
    const stored = getStoredUser();
    if (!token || !stored) {
      router.replace('/login');
      return;
    }
    setUser(stored);
    setReady(true);
  }, [router]);

  if (!ready || !user) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f8f6f0', color: '#14233d', fontFamily: 'sans-serif' }}>
        <p>Loading workspace...</p>
      </main>
    );
  }

  return <HomeApp userId={user.id} userEmail={user.email || ''} />;
}