import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { Film } from "@/film/Film";
import { DURATION, FPS, buildCues, toSrt } from "@/film/cues";

// The film route: /film?t=12.5 shows the frame at 12.5 seconds. The recorder (video/record.mjs) opens it once,
// then calls window.__film.seek(seconds) before each picture.
export const Route = createFileRoute("/film")({
  validateSearch: (search: Record<string, unknown>) => ({ t: Number(search["t"] ?? 0) || 0 }),
  head: () => ({ meta: [{ title: "Lucide: the film" }, { name: "robots", content: "noindex" }] }),
  component: FilmRoute,
});

declare global {
  interface Window {
    __film?: { duration: number; fps: number; srt: string; seek: (seconds: number) => void };
  }
}

function FilmRoute() {
  const { t } = Route.useSearch();
  const [seconds, setSeconds] = useState(t);
  const cues = useMemo(buildCues, []);
  useEffect(() => {
    window.__film = {
      duration: DURATION,
      fps: FPS,
      srt: toSrt(cues),
      seek: (value) => flushSync(() => setSeconds(value)),
    };
    return () => {
      delete window.__film;
    };
  }, [cues]);
  return (
    <div className="min-h-screen bg-ink">
      <Film seconds={Math.max(0, Math.min(DURATION, seconds))} cues={cues} />
    </div>
  );
}
