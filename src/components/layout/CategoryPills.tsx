"use client";

import React from "react";
import { useIptv } from "@/context/IptvContext";
import { getCategoryIcon } from "@/components/layout/CategorySidebar";

export function CategoryPills() {
  const {
    channels,
    categories,
    favorites,
    selectedCategory,
    setSelectedCategory,
  } = useIptv();

  const items = [
    { name: "Todos", count: channels.length },
    { name: "Favoritos", count: favorites.length },
    ...categories,
  ];

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar lg:hidden">
      {items.map((item) => {
        const active = selectedCategory === item.name;
        return (
          <button
            key={item.name}
            type="button"
            onClick={() => setSelectedCategory(item.name)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
              active
                ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-300 shadow-[0_0_14px_rgba(0,216,255,0.18)]"
                : "border-slate-800 bg-[#0d1321] text-slate-300 hover:border-slate-700 hover:text-white"
            }`}
          >
            {getCategoryIcon(item.name)}
            <span>{item.name}</span>
            <span className="rounded-full bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-slate-400">
              {item.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
