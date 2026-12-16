"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";

export type DeviceMode = "desktop" | "android" | "firetv";
export type DevicePreference = "auto" | DeviceMode;

interface DeviceContextValue {
  mode: DeviceMode;
  detectedMode: DeviceMode;
  preference: DevicePreference;
  setPreference: (pref: DevicePreference) => void;
  isFireTv: boolean;
  isAndroid: boolean;
  isDesktop: boolean;
}

const DeviceContext = createContext<DeviceContextValue | null>(null);

export function detectDeviceFromUA(): DeviceMode {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent || "";

  // Amazon Fire TV Stick / Fire TV Cube / Silk TV / Android TV / Google TV / Smart TV
  const fireTvRegex =
    /\b(AFT[A-Z0-9]{1,5}|Fire\s?TV|FireTV|Silk|AmazonWebAppPlatform|Android\s?TV|GoogleTV|SmartTV|SMART-TV|Tizen|Web0S|BRAVIA|MIBOX|SHIELD)\b/i;
  if (fireTvRegex.test(ua)) {
    return "firetv";
  }

  // Android WebView running on a TV (large screen without coarse touch pointer)
  if (
    /Android/i.test(ua) &&
    window.innerWidth >= 960 &&
    typeof window.matchMedia === "function" &&
    !window.matchMedia("(pointer: coarse)").matches
  ) {
    return "firetv";
  }

  // Android phones & tablets (or mobile touch screens)
  if (/Android/i.test(ua) || (/Mobile|iPhone|iPad/i.test(ua) && window.innerWidth < 1024)) {
    return "android";
  }

  return "desktop";
}

export function DeviceProvider({ children }: { children: React.ReactNode }) {
  const [detectedMode, setDetectedMode] = useState<DeviceMode>("desktop");
  const [preference, setPreference] = useLocalStorage<DevicePreference>(
    "tvpato_device_mode_v1",
    "auto"
  );

  useEffect(() => {
    const update = () => setDetectedMode(detectDeviceFromUA());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const mode: DeviceMode = preference === "auto" ? detectedMode : preference;

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-device", mode);
    }
  }, [mode]);

  return React.createElement(
    DeviceContext.Provider,
    {
      value: {
        mode,
        detectedMode,
        preference,
        setPreference,
        isFireTv: mode === "firetv",
        isAndroid: mode === "android",
        isDesktop: mode === "desktop",
      },
    },
    children
  );
}

export function useDeviceMode() {
  const ctx = useContext(DeviceContext);
  if (!ctx) {
    throw new Error("useDeviceMode debe usarse dentro de DeviceProvider");
  }
  return ctx;
}
