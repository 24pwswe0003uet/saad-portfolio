import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";

type Breakpoint = "mobile" | "tablet" | "desktop";

interface ViewportState {
  breakpoint: Breakpoint;
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

const MOBILE_MAX = 768;
const TABLET_MAX = 1024;

function getBreakpoint(width: number): Breakpoint {
  if (width < MOBILE_MAX) return "mobile";
  if (width < TABLET_MAX) return "tablet";
  return "desktop";
}

function createState(width: number, height: number): ViewportState {
  const breakpoint = getBreakpoint(width);
  return {
    breakpoint,
    width,
    height,
    isMobile: breakpoint === "mobile",
    isTablet: breakpoint === "tablet",
    isDesktop: breakpoint === "desktop",
  };
}

const ViewportContext = createContext<ViewportState>(
  createState(
    typeof window !== "undefined" ? window.innerWidth : 1024,
    typeof window !== "undefined" ? window.innerHeight : 768
  )
);

export function ViewportProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() =>
    createState(window.innerWidth, window.innerHeight)
  );

  const handleResize = useCallback(() => {
    // Coalesce with rAF to avoid layout thrash
    requestAnimationFrame(() => {
      setState(createState(window.innerWidth, window.innerHeight));
    });
  }, []);

  useEffect(() => {
    const observer = new ResizeObserver(() => handleResize());
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, [handleResize]);

  return (
    <ViewportContext.Provider value={state}>{children}</ViewportContext.Provider>
  );
}

export function useViewport(): ViewportState {
  return useContext(ViewportContext);
}
