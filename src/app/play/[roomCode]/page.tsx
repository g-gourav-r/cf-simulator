import { Suspense } from 'react';
import { PlayerScreen } from '@/components/PlayerScreen';

async function PlayRoomContent({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const { roomCode } = await params;
  return <PlayerScreen rawRoomCode={roomCode} />;
}

export default function PlayRoomPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex-1 flex items-center justify-center p-6 text-sm text-stone-500">
          Connecting to Classroom...
        </main>
      }
    >
      <PlayRoomContent params={params} />
    </Suspense>
  );
}
