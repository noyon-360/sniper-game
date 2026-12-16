"use client";

import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { MissionNotice } from "./mission-notice";

interface State {
  error: Error | null;
}

/**
 * Catches errors from the 3D scene (lost WebGL context, shader failures) so
 * the player gets a way out instead of a blank page. Error boundaries still
 * have to be class components.
 */
export class SceneErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("Mission scene crashed:", error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <MissionNotice
        title="The scene stopped"
        actions={
          <Button className="w-full" onClick={() => window.location.reload()} autoFocus>
            Reload mission
          </Button>
        }
      >
        <p>Something went wrong while drawing the area. Your progress is saved.</p>
        <p className="type-mono">{this.state.error.message}</p>
      </MissionNotice>
    );
  }
}
