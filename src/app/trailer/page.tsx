import React from "react";

interface TrailerPageProps {
  searchParams: Promise<{ v?: string }>;
}

export default async function TrailerPage({ searchParams }: TrailerPageProps) {
  const params = await searchParams;
  const rawKey = params.v ?? "";
  const safeKey = rawKey.replace(/[^a-zA-Z0-9_-]/g, "");

  if (!safeKey) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-black text-sm text-slate-400">
        Tráiler no disponible.
      </div>
    );
  }

  const embedUrl = `https://www.youtube.com/embed/${safeKey}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&fs=1`;

  return (
    <main className="fixed inset-0 h-screen w-screen overflow-hidden bg-black">
      <iframe
        id="yt"
        src={embedUrl}
        title="Tráiler oficial"
        className="h-full w-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </main>
  );
}
