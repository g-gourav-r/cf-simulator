import { Suspense } from 'react';
import { LandingClient } from '@/components/LandingClient';
import { normalizeRoomCode } from '@/lib/game-logic';

async function HomeContent({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawCode = typeof params.code === 'string' ? params.code : '';
  const initialRoomCode = rawCode ? normalizeRoomCode(rawCode) : '';

  return <LandingClient key={initialRoomCode} initialRoomCode={initialRoomCode} />;
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<LandingClient />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
