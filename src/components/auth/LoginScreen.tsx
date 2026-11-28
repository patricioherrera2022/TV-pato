"use client";

import React, { useState } from "react";
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDeviceMode } from "@/hooks/useDeviceMode";

export function LoginScreen() {
  const { login, register } = useAuth();
  const { mode } = useDeviceMode();

  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (isRegister) {
        await register(username, password, displayName);
      } else {
        await login(username, password);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al autenticar."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await login("admin", "pato1234");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo ingresar con la cuenta demo."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#060911] px-4 py-10 text-slate-100">
      {/* Ambient cyan/blue glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-cyan-500/15 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-slate-800/90 bg-[#0b1120]/95 p-7 shadow-[0_24px_80px_-20px_rgba(0,216,255,0.25)] backdrop-blur-xl sm:p-8">
        {/* Brand */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="h-24 w-24 overflow-hidden rounded-3xl border border-cyan-400/40 bg-[#060911] shadow-[0_0_34px_rgba(0,216,255,0.45)]">
            <img
              src="/icons/logo.png"
              alt="TV Pato"
              className="h-full w-full object-cover"
            />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
            TV <span className="text-cyan-400">Pato</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Televisión en Vivo · Argentina, Latam y el Mundo
            {mode === "firetv" ? " · Modo Fire TV" : mode === "android" ? " · Android" : ""}
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-[#060911] p-1">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
              !isRegister
                ? "bg-cyan-500 text-slate-950 shadow-[0_0_14px_rgba(0,216,255,0.3)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Iniciar sesión</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
              isRegister
                ? "bg-cyan-500 text-slate-950 shadow-[0_0_14px_rgba(0,216,255,0.3)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Crear cuenta</span>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Nombre visible
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ej. Pato"
                className="w-full rounded-xl border border-slate-800 bg-[#060911] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Usuario o email
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded-xl border border-slate-800 bg-[#060911] py-2.5 pl-10 pr-3.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-800 bg-[#060911] py-2.5 pl-10 pr-10 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 py-3 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_rgba(0,216,255,0.35)] transition-all hover:brightness-110 disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isRegister ? "Crear cuenta y entrar" : "Entrar a TV Pato"}</span>
          </button>
        </form>

        {/* Quick 1-click access (great for Fire TV remote!) */}
        {!isRegister && (
          <div className="mt-5 border-t border-slate-800/80 pt-5">
            <button
              type="button"
              disabled={submitting}
              onClick={handleQuickDemo}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 py-2.5 text-xs font-bold text-cyan-300 transition-colors hover:bg-cyan-500/20 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              <span>Acceso rápido Demo (admin / pato1234)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
