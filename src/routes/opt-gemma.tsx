import { createFileRoute } from "@tanstack/react-router";
import { TrackPage, trackHead } from "@/components/halo/TrackPage";

export const Route = createFileRoute("/opt-gemma")({
  head: () => trackHead("gemma"),
  component: () => <TrackPage id="gemma" />,
});
