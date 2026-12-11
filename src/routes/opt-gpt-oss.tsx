import { createFileRoute } from "@tanstack/react-router";
import { TrackPage, trackHead } from "@/components/halo/TrackPage";

export const Route = createFileRoute("/opt-gpt-oss")({
  head: () => trackHead("gpt-oss"),
  component: () => <TrackPage id="gpt-oss" />,
});
