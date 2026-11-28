"use client";

import React, { useState } from "react";
import {
  ClipboardPaste,
  FileUp,
  Link2,
  Loader2,
  PlayCircle,
  Trash2,
  Tv,
  X,
} from "lucide-react";
import { useIptv } from "@/context/IptvContext";

interface PlaylistModalProps {
  open: boolean;
  onClose: () => void;
}

type ImportTab = "paste" | "url" | "file";

export function PlaylistModal({ open, onClose }: PlaylistModalProps) {
  const {
    customPlaylists,
    activeCustomPlaylistId,
    selectCustomPlaylist,
    addCustomPlaylistFromUrl,
    addCustomPlaylistFromText,
    removeCustomPlaylist,
    loadDemoPlaylist,
  } = useIptv();

  const [tab, setTab] = useState<ImportTab>("paste");
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!open) return null;

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await addCustomPlaylistFromUrl(name || "Lista M3U", url.trim());
      setName("");
      setUrl("");
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo importar la lista."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) {
      setFormError("Pegá primero el contenido #EXTM3U.");
      return;
    }
    setFormError(null);
    try {
      addCustomPlaylistFromText(name || "Mi lista pegada", rawText);
      setRawText("");
      setName("");
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Texto M3U inválido."
      );
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    try {
      const text = await file.text();
      addCustomPlaylistFromText(
        name || file.name.replace(/\.(m3u8?|txt)$/i, ""),
        text
      );
      setName("");
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Archivo M3U inválido."
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gestionar listas M3U"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-800 bg-[#0b1120] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Tv className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white">
              Mis Listas M3U (local)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[78vh] space-y-5 overflow-y-auto p-6">
          <p className="text-xs text-slate-400">
            Pegá directamente bloques <code className="text-cyan-300">#EXTM3U</code>, cargá una URL o subí un archivo{" "}
            <code className="text-cyan-300">.m3u / .m3u8</code>. Se guardan únicamente en tu navegador.
          </p>

          {/* Import Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-[#060911] p-1">
            {(
              [
                { id: "paste", label: "Pegar M3U", icon: <ClipboardPaste className="h-3.5 w-3.5" /> },
                { id: "url", label: "Desde URL", icon: <Link2 className="h-3.5 w-3.5" /> },
                { id: "file", label: "Subir archivo", icon: <FileUp className="h-3.5 w-3.5" /> },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setFormError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                  tab === item.id
                    ? "bg-cyan-500 text-slate-950 shadow-[0_0_14px_rgba(0,216,255,0.3)]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Playlist Name */}
          <div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre de tu lista (ej. Mis Canales)"
              className="w-full rounded-xl border border-slate-800 bg-[#060911] px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>

          {/* Tab 1: Paste raw M3U */}
          {tab === "paste" && (
            <form onSubmit={handlePasteSubmit} className="space-y-3">
              <textarea
                rows={7}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={"#EXTM3U\n#EXTINF:-1 group-title=\"Noticias\", Mi Canal\nhttps://ejemplo.com/stream/index.m3u8"}
                className="w-full rounded-2xl border border-slate-800 bg-[#060911] p-3 font-mono text-[11px] leading-relaxed text-slate-200 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  Cargar y reproducir lista
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await loadDemoPlaylist();
                    onClose();
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  Lista Demo HLS
                </button>
              </div>
            </form>
          )}

          {/* Tab 2: URL */}
          {tab === "url" && (
            <form onSubmit={handleAddUrl} className="space-y-3">
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://ejemplo.com/lista.m3u8"
                  className="w-full rounded-xl border border-slate-800 bg-[#060911] py-2.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Importar URL
              </button>
            </form>
          )}

          {/* Tab 3: File Upload */}
          {tab === "file" && (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700 bg-[#060911] px-6 py-8 text-center transition-colors hover:border-cyan-400/60">
              <FileUp className="h-7 w-7 text-cyan-400" />
              <span className="text-xs font-bold text-white">
                Elegir archivo .m3u o .m3u8
              </span>
              <span className="text-[11px] text-slate-500">
                Soporta etiquetas #EXTVLCOPT, #KODIPROP, url-tvg y múltiples espejos
              </span>
              <input
                type="file"
                accept=".m3u,.m3u8,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          )}

          {formError && (
            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {formError}
            </p>
          )}

          {/* Saved custom playlists */}
          {customPlaylists.length > 0 && (
            <div className="space-y-2 border-t border-slate-800 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Tus listas guardadas ({customPlaylists.length})
              </h3>
              <div className="space-y-2">
                {customPlaylists.map((pl) => {
                  const active = activeCustomPlaylistId === pl.id;
                  return (
                    <div
                      key={pl.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                        active
                          ? "border-cyan-400/50 bg-cyan-500/10"
                          : "border-slate-800 bg-[#060911]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          selectCustomPlaylist(pl.id);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-xs font-bold text-white">
                          {pl.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {pl.channels.length} canales
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCustomPlaylist(pl.id)}
                        aria-label={`Eliminar ${pl.name}`}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
