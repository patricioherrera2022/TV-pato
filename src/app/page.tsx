"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { CategorySidebar } from "@/components/layout/CategorySidebar";
import { CategoryPills } from "@/components/layout/CategoryPills";
import { HeroPlayer } from "@/components/player/HeroPlayer";
import { ChannelGrid } from "@/components/channels/ChannelGrid";
import { PlaylistModal } from "@/components/modals/PlaylistModal";
import { ParentalPinModal } from "@/components/modals/ParentalPinModal";
import { MoviesSection } from "@/components/vod/MoviesSection";
import { TvRemoteController } from "@/components/layout/TvRemoteController";
import { AndroidBottomBar } from "@/components/layout/AndroidBottomBar";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { useDeviceMode } from "@/hooks/useDeviceMode";
import { useAuth } from "@/context/AuthContext";
import { useIptv } from "@/context/IptvContext";

export default function HomePage() {
  const [activeView, setActiveView] = useState<"live" | "movies">("live");
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const { isFireTv, isAndroid } = useDeviceMode();
  const { user, authLoading } = useAuth();
  const { pinModalOpen, closePinModal, verifyAdultPin } = useIptv();

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#060911] text-slate-300">
        <div className="h-16 w-16 overflow-hidden rounded-2xl border border-cyan-400/40 bg-[#060911] shadow-[0_0_24px_rgba(0,216,255,0.4)]">
          <img src="/icons/logo.png" alt="TV Pato" className="h-full w-full object-cover" />
        </div>
        <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginScreen />
        <TvRemoteController />
      </>
    );
  }

  return (
    <div
      className={`flex min-h-screen flex-col bg-[#060911] text-slate-100 ${
        isAndroid ? "pb-20" : isFireTv ? "pb-16" : ""
      }`}
    >
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenPlaylistModal={() => setPlaylistModalOpen(true)}
      />

      {activeView === "movies" ? (
        <MoviesSection />
      ) : (
        <div
          className={`mx-auto flex w-full max-w-[1680px] flex-1 ${
            isFireTv ? "px-6 py-3" : ""
          }`}
        >
          <CategorySidebar />

          <main className="min-w-0 flex-1 px-4 py-5 lg:px-6 lg:py-6">
            <CategoryPills />
            <div className="mt-3 lg:mt-0">
              <HeroPlayer />
              <ChannelGrid />
            </div>
          </main>
        </div>
      )}

      <TvRemoteController />
      <AndroidBottomBar
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenPlaylistModal={() => setPlaylistModalOpen(true)}
      />

      <PlaylistModal
        open={playlistModalOpen}
        onClose={() => setPlaylistModalOpen(false)}
      />

      <ParentalPinModal
        open={pinModalOpen}
        onClose={closePinModal}
        onVerifyPin={verifyAdultPin}
      />
    </div>
  );
}
