import { Suspense } from 'react';
import { HostDashboard } from '@/components/HostDashboard';

async function HostRoomContent({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const { roomCode } = await params;
  return <HostDashboard rawRoomCode={roomCode} />;
}

export default function HostRoomPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex-1 flex items-center justify-center p-6 text-sm text-stone-500">
          Loading Facilitator Dashboard...
        </main>
      }
    >
      <HostRoomContent params={params} />
    </Suspense>
  );
}
