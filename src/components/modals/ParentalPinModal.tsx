"use client";

import React, { useEffect, useState } from "react";
import { Delete, Lock, ShieldCheck, X } from "lucide-react";

interface ParentalPinModalProps {
  open: boolean;
  onClose: () => void;
  onVerifyPin: (pin: string) => boolean;
}

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export function ParentalPinModal({
  open,
  onClose,
  onVerifyPin,
}: ParentalPinModalProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    if (open) {
      setPin("");
      setError(false);
    }
  }, [open]);

  const appendDigit = (digit: string) => {
    setError(false);
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      const next = prev + digit;
      if (next.length === 4) {
        const ok = onVerifyPin(next);
        if (!ok) {
          setError(true);
          setTimeout(() => setPin(""), 420);
        }
      }
      return next;
    });
  };

  const backspace = () => {
    setError(false);
    setPin((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (/^\d$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Control Parental PIN"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xs overflow-hidden rounded-3xl border border-slate-800 bg-[#0b1120] p-6 text-center shadow-[0_24px_80px_-20px_rgba(0,216,255,0.3)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
          <Lock className="h-6 w-6" />
        </div>

        <h2 className="text-base font-extrabold text-white">
          Contenido para Adultos (+18)
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Ingresá el código PIN de 4 dígitos para desbloquear.
        </p>

        {/* PIN Dots */}
        <div className="my-5 flex items-center justify-center gap-3">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`flex h-11 w-11 items-center justify-center rounded-xl border text-lg font-bold transition-all ${
                  error
                    ? "border-red-500 bg-red-500/15 text-red-400"
                    : filled
                    ? "border-cyan-400 bg-cyan-500/15 text-cyan-300 shadow-[0_0_14px_rgba(0,216,255,0.25)]"
                    : "border-slate-800 bg-[#060911] text-slate-600"
                }`}
              >
                {filled ? "●" : ""}
              </div>
            );
          })}
        </div>

        {error && (
          <p className="mb-3 text-xs font-semibold text-red-400">
            Código incorrecto. Intentá nuevamente.
          </p>
        )}

        {/* Numeric Keypad (PC, Android & Fire TV D-Pad friendly) */}
        <div className="grid grid-cols-3 gap-2">
          {DIGITS.map((d, idx) => {
            if (d === "") {
              return (
                <div
                  key={idx}
                  className="flex h-12 items-center justify-center text-slate-700"
                >
                  <ShieldCheck className="h-4 w-4" />
                </div>
              );
            }
            if (d === "del") {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={backspace}
                  aria-label="Borrar"
                  className="flex h-12 items-center justify-center rounded-xl border border-slate-800 bg-[#060911] text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white"
                >
                  <Delete className="h-4 w-4" />
                </button>
              );
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => appendDigit(d)}
                className="flex h-12 items-center justify-center rounded-xl border border-slate-800 bg-[#060911] text-base font-bold text-white transition-all hover:border-cyan-400/50 hover:bg-cyan-500/10 hover:text-cyan-300 active:scale-95"
              >
                {d}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
