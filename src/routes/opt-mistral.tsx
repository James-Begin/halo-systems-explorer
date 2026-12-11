import { createFileRoute } from "@tanstack/react-router";
import { TrackPage, trackHead } from "@/components/halo/TrackPage";

export const Route = createFileRoute("/opt-mistral")({
  head: () => trackHead("mistral"),
  component: () => <TrackPage id="mistral" />,
});
