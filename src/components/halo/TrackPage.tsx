import { trackById } from "@/data/tracks";
import { BASE_SHORT } from "@/data/codeFiles";
import { Explorer } from "./Explorer";
import { Writeup } from "./Writeup";

export function TrackPage({ id }: { id: string }) {
  const track = trackById(id);
  return (
    <main className="mx-auto max-w-[1600px] px-4 pb-20 pt-4">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-lg font-semibold tracking-tight">{track.model}</h1>
        <span className="num text-sm text-primary">{track.headline}</span>
        <span className="num text-[11px] text-muted-foreground">
          {track.trackId} / {track.branch} / base {BASE_SHORT} / {track.setup} / Team lead: @James-Begin
        </span>
      </div>
      <Explorer key={track.id} track={track} />
      <p className="mb-8 mt-3 max-w-4xl text-sm leading-6 text-muted-foreground">{track.summary}</p>
      <Writeup key={`writeup-${track.id}`} track={track} />
    </main>
  );
}

export function trackHead(id: string) {
  const t = trackById(id);
  const title = `${t.model} ${t.headline} | Halo X-Ray`;
  return {
    meta: [
      { title },
      { name: "description", content: t.summary },
      { property: "og:title", content: title },
      { property: "og:description", content: t.summary },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
