/**
 * src/intro/LandingView.tsx
 * Horror game title screen â€” glitch text, scanlines, flickering, atmospheric.
 * Single ENTER button. Classic fallback auto-detects (no user choice needed).
 */
import { useCallback, useEffect, useRef, useState } from "react";

interface LandingViewProps {
  onEnter: () => void;
  onClassic: () => void;
}

export function LandingView({ onEnter, onClassic }: LandingViewProps) {
  const [phase, setPhase] = useState<"intro" | "ready" | "exit">("intro");
  const [glitchText, setGlitchText] = useState("SAAD");
  const containerRef = useRef<HTMLDivElement>(null);

  /* â”€â”€ Glitch text animation on mount â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  useEffect(() => {
    const chars = "â–‘â–’â–“â–ˆâ–„â–€â– â–¡â–ªâ–«â—â—‹â—†â—‡";
    const target = "SAAD";
    let frame = 0;
    const totalFrames = 20;

    const interval = setInterval(() => {
      frame++;
      if (frame >= totalFrames) {
        setGlitchText(target);
        setPhase("ready");
        clearInterval(interval);
        return;
      }
      // Progressively reveal real characters
      const revealed = Math.floor((frame / totalFrames) * target.length);
      let text = "";
      for (let i = 0; i < target.length; i++) {
        if (i < revealed) {
          text += target[i];
        } else {
          text += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      setGlitchText(text);
    }, 80);

    return () => clearInterval(interval);
  }, []);

  /* â”€â”€ Random flicker on the title â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  const [flicker, setFlicker] = useState(false);
  useEffect(() => {
    if (phase !== "ready") return;
    const flickerLoop = () => {
      const delay = 2000 + Math.random() * 5000;
      const timeout = setTimeout(() => {
        setFlicker(true);
        setTimeout(() => setFlicker(false), 50 + Math.random() * 100);
        flickerLoop();
      }, delay);
      return timeout;
    };
    const t = flickerLoop();
    return () => clearTimeout(t);
  }, [phase]);

  /* â”€â”€ Enter handler with fade-out â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  const handleEnter = useCallback(() => {
    // Check WebGL support
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl) {
        onClassic();
        return;
      }
    } catch {
      onClassic();
      return;
    }

    setPhase("exit");
    setTimeout(onEnter, 1200);
  }, [onEnter, onClassic]);

  /* â”€â”€ Keyboard: Enter to start â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Enter" || e.code === "Space") {
        e.preventDefault();
        if (phase === "ready") handleEnter();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, handleEnter]);

  return (
    <div
      ref={containerRef}
      style={{
        position: "fixed",
        inset: 0,
        background: "#0a0a0a",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        opacity: phase === "exit" ? 0 : 1,
        transition: phase === "exit" ? "opacity 1.2s ease-out" : "none",
        zIndex: 100,
      }}
    >
      {/* Scanline overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.15) 2px, rgba(0,0,0,0.15) 4px)",
          pointerEvents: "none",
          zIndex: 2,
        }}
      />

      {/* Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.7) 100%)",
          pointerEvents: "none",
          zIndex: 2,
        }}
      />

      {/* Noise grain overlay */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.04,
          pointerEvents: "none",
          zIndex: 2,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "128px 128px",
        }}
      />

      {/* Ambient particles */}
      <style>{`
        @keyframes float-up {
          0% { transform: translateY(100vh) translateX(0); opacity: 0; }
          10% { opacity: 0.4; }
          90% { opacity: 0.4; }
          100% { transform: translateY(-10vh) translateX(30px); opacity: 0; }
        }
        @keyframes pulse-glow {
          0%, 100% { text-shadow: 0 0 20px rgba(220,236,245,0.3), 0 0 40px rgba(220,236,245,0.1); }
          50% { text-shadow: 0 0 30px rgba(220,236,245,0.5), 0 0 60px rgba(220,236,245,0.2), 0 0 80px rgba(220,236,245,0.1); }
        }
        @keyframes blink-cursor {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes fade-in-up {
          0% { opacity: 0; transform: translateY(20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes btn-idle {
          0%, 100% { box-shadow: 0 0 8px rgba(220,236,245,0.2), inset 0 0 8px rgba(220,236,245,0.05); }
          50% { box-shadow: 0 0 16px rgba(220,236,245,0.35), inset 0 0 12px rgba(220,236,245,0.1); }
        }
      `}</style>

      {/* Floating dust particles */}
      {Array.from({ length: 15 }).map((_, i) => (
        <div
          key={i}
          aria-hidden="true"
          style={{
            position: "absolute",
            width: `${1 + Math.random() * 2}px`,
            height: `${1 + Math.random() * 2}px`,
            background: "rgba(220,236,245,0.4)",
            borderRadius: "50%",
            left: `${Math.random() * 100}%`,
            animation: `float-up ${8 + Math.random() * 12}s linear infinite`,
            animationDelay: `${Math.random() * 10}s`,
            zIndex: 1,
          }}
        />
      ))}

      {/* Main content */}
      <div
        style={{
          position: "relative",
          zIndex: 3,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "24px",
        }}
      >
        {/* Title */}
        <h1
          style={{
            fontFamily: "var(--font-display, 'Press Start 2P', monospace)",
            fontSize: "clamp(2.5rem, 8vw, 5rem)",
            color: flicker ? "transparent" : "#e8e8e8",
            letterSpacing: "0.3em",
            margin: 0,
            animation:
              phase === "ready" ? "pulse-glow 4s ease-in-out infinite" : "none",
            transition: "color 0.05s",
            textShadow: flicker
              ? "none"
              : "0 0 20px rgba(220,236,245,0.3), 0 0 40px rgba(220,236,245,0.1)",
          }}
        >
          {glitchText}
        </h1>

        {/* Subtitle with typing cursor */}
        <p
          style={{
            fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
            fontSize: "clamp(0.6rem, 1.5vw, 0.85rem)",
            color: "rgba(220,236,245,0.6)",
            letterSpacing: "0.25em",
            textTransform: "uppercase",
            margin: 0,
            opacity: phase === "ready" ? 1 : 0,
            transition: "opacity 0.8s ease 0.3s",
          }}
        >
          {"INTERACTIVE DIGITAL PORTFOLIO"}
          <span
            style={{
              display: "inline-block",
              width: "8px",
              height: "14px",
              background: "rgba(220,236,245,0.6)",
              marginLeft: "4px",
              verticalAlign: "middle",
              animation: "blink-cursor 1s step-end infinite",
            }}
          />
        </p>

        {/* Tagline */}
        <p
          style={{
            fontFamily: "var(--font-body, 'Inter', sans-serif)",
            fontSize: "clamp(0.8rem, 2vw, 1rem)",
            color: "rgba(255,255,255,0.35)",
            margin: 0,
            opacity: phase === "ready" ? 1 : 0,
            transition: "opacity 0.8s ease 0.6s",
          }}
        >
          A dark, immersive 3D experience
        </p>

        {/* Enter button */}
        <button
          onClick={handleEnter}
          disabled={phase !== "ready"}
          style={{
            fontFamily: "var(--font-display, 'Press Start 2P', monospace)",
            fontSize: "clamp(0.65rem, 1.2vw, 0.8rem)",
            color: "#dcecf5",
            background: "transparent",
            border: "1px solid rgba(220,236,245,0.3)",
            padding: "16px 48px",
            cursor: phase === "ready" ? "pointer" : "default",
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            opacity: phase === "ready" ? 1 : 0,
            animation:
              phase === "ready"
                ? "fade-in-up 0.6s ease-out 0.9s both, btn-idle 3s ease-in-out 1.5s infinite"
                : "none",
            transition: "border-color 0.3s, background 0.3s",
            position: "relative",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "rgba(220,236,245,0.7)";
            e.currentTarget.style.background = "rgba(220,236,245,0.08)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "rgba(220,236,245,0.3)";
            e.currentTarget.style.background = "transparent";
          }}
          aria-label="Enter the portfolio experience"
        >
          {"[ ENTER ]"}
        </button>

        {/* Hint text */}
        <p
          style={{
            fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
            fontSize: "0.6rem",
            color: "rgba(255,255,255,0.15)",
            margin: 0,
            opacity: phase === "ready" ? 1 : 0,
            transition: "opacity 0.8s ease 1.2s",
            letterSpacing: "0.1em",
          }}
        >
          PRESS ENTER OR CLICK TO BEGIN
        </p>
      </div>
    </div>
  );
}
