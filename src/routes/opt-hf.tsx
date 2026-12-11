import { createFileRoute } from "@tanstack/react-router";
import { TrackPage, trackHead } from "@/components/halo/TrackPage";

export const Route = createFileRoute("/opt-hf")({
  head: () => trackHead("hf"),
  component: () => <TrackPage id="hf" />,
});
