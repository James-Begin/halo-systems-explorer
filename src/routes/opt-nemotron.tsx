import { createFileRoute } from "@tanstack/react-router";
import { TrackPage, trackHead } from "@/components/halo/TrackPage";

export const Route = createFileRoute("/opt-nemotron")({
  head: () => trackHead("nemotron"),
  component: () => <TrackPage id="nemotron" />,
});
