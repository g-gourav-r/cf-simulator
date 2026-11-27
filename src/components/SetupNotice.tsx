'use client';

export function SetupNotice() {
  return (
    <div className="max-w-xl mx-auto my-8 rounded-xl border border-stone-300 bg-white p-6 text-stone-800">
      <div className="space-y-2 text-sm">
        <h2 className="font-semibold text-base text-stone-900">
          Supabase configuration needed
        </h2>
        <p className="text-stone-600 leading-relaxed">
          Add <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
          <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{' '}
          <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">.env.local</code>, then restart the server.
        </p>
      </div>
    </div>
  );
}
