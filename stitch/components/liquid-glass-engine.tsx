"use client";

import { useEffect } from "react";

/**
 * Liquid Glass Ultra Engine:
 * 1. Global SVG Optical Chromatic Refraction Filter (#liquid-glass-refract)
 * 2. Ambient Fluid Prismatic Aurora Mesh Canvas (Light: Crystal Pearl Ice / Dark: Obsidian Sapphire)
 * 3. Passive rAF pointer tracker for interactive specular surface highlights (--lg-x, --lg-y)
 */
export function LiquidGlassEngine() {
  useEffect(() => {
    let rafId = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        document.documentElement.style.setProperty("--lg-x", `${e.clientX}px`);
        document.documentElement.style.setProperty("--lg-y", `${e.clientY}px`);
        rafId = 0;
      });
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      {/* Optical SVG Filter Definitions for Liquid Glass Refraction */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed h-0 w-0 opacity-0"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="liquid-glass-refract" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.016"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation="2.5" result="smoothNoise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="smoothNoise"
              scale="6"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Fixed Spatial Fluid Prismatic Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        {/* Base Iridescent Canvas */}
        <div className="absolute inset-0 bg-[#eef3fb] dark:bg-[#040711] transition-colors duration-500" />

        {/* Drifting Liquid Prismatic Orbs */}
        <div className="liquid-orb-slow absolute -left-[12%] -top-[14%] h-[58vw] max-h-[760px] w-[58vw] max-w-[760px] rounded-full bg-gradient-to-br from-sky-400/35 via-indigo-400/25 to-cyan-300/20 dark:from-indigo-600/28 dark:via-sky-500/18 dark:to-cyan-400/12 blur-[120px]" />
        <div className="liquid-orb-reverse absolute -right-[10%] top-[8%] h-[52vw] max-h-[680px] w-[52vw] max-w-[680px] rounded-full bg-gradient-to-bl from-violet-400/30 via-fuchsia-300/20 to-sky-300/25 dark:from-violet-600/22 dark:via-cyan-500/16 dark:to-blue-600/15 blur-[130px]" />
        <div className="liquid-orb-slow absolute bottom-[-18%] left-[18%] h-[55vw] max-h-[720px] w-[55vw] max-w-[720px] rounded-full bg-gradient-to-tr from-cyan-300/35 via-blue-400/20 to-indigo-300/25 dark:from-cyan-500/20 dark:via-indigo-600/18 dark:to-emerald-500/10 blur-[135px]" />

        {/* Interactive Cursor Ambient Caustic Halo */}
        <div
          className="hidden md:block absolute inset-0 opacity-70 dark:opacity-90 transition-opacity duration-300"
          style={{
            background:
              "radial-gradient(650px circle at var(--lg-x, 50vw) var(--lg-y, 30vh), rgba(56, 189, 248, 0.09), rgba(99, 102, 241, 0.05) 38%, transparent 70%)",
          }}
        />

        {/* Ultra-fine Spatial Grid Sheen */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(99,102,241,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(99,102,241,0.045)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.024)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.024)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_85%_75%_at_50%_35%,#000_45%,transparent_100%)]" />
      </div>
    </>
  );
}
