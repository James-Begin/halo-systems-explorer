import { createFileRoute } from "@tanstack/react-router";
import { TrackPage, trackHead } from "@/components/halo/TrackPage";

export const Route = createFileRoute("/opt-inkling")({
  head: () => trackHead("inkling"),
  component: () => <TrackPage id="inkling" />,
});
