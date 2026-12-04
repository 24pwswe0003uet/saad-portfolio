import { useState, useCallback } from "react";
import type { ViewId } from "./app/views";
import { ViewportProvider } from "./ui/ViewportProvider";
import { LandingView } from "./intro/LandingView";
import { WorldView } from "./app/WorldView";
import { ClassicView } from "./app/ClassicView";

export function App() {
  const [currentView, setCurrentView] = useState<ViewId>("landing");

  const navigate = useCallback((view: ViewId) => {
    setCurrentView(view);
    window.scrollTo(0, 0);
  }, []);

  return (
    <ViewportProvider>
      {currentView === "landing" && (
        <LandingView
          onEnter={() => navigate("world")}
          onSkip={() => navigate("world")}
          onClassic={() => navigate("classic")}
        />
      )}
      {currentView === "world" && <WorldView onNavigate={navigate} />}
      {currentView === "classic" && <ClassicView onNavigate={navigate} />}
    </ViewportProvider>
  );
}
