import { createFileRoute } from "@tanstack/react-router";
import { TrackPage, trackHead } from "@/components/halo/TrackPage";

export const Route = createFileRoute("/opt-meta")({
  head: () => trackHead("meta"),
  component: () => <TrackPage id="meta" />,
});
