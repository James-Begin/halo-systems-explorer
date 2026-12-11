import { trackById } from "@/data/tracks";
import { BASE_SHORT, REPO_URL } from "@/data/codeFiles";
import { Explorer } from "./Explorer";
import { Writeup } from "./Writeup";

export function TrackPage({ id }: { id: string }) {
  const track = trackById(id);
  return (
    <main className="mx-auto max-w-[1440px] px-6 pb-24 pt-8">
      <header className="mb-6 border-b border-foreground/20 pb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground">
              Track <span className="num text-foreground">{track.trackId}</span>
            </p>
            <h1 className="font-serif-display mt-1 break-words text-[26px] font-semibold leading-tight tracking-[-0.015em] text-foreground sm:text-[32px]">
              {track.model}
            </h1>
          </div>
          <div className="num text-2xl font-semibold tracking-tight text-primary sm:text-[28px]">{track.headline}</div>
        </div>

        <p className="mt-3 max-w-[74ch] text-[15px] leading-relaxed text-foreground/85">{track.summary}</p>

        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-xs text-muted-foreground">
          <div>
            <dt className="inline">Team lead: </dt>
            <dd className="num inline text-foreground">@James-Begin</dd>
          </div>
          <div>
            <dt className="inline">Branch: </dt>
            <dd className="num inline">
              <a
                href={`${REPO_URL}/tree/${track.branch}`}
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline underline-offset-4"
              >
                {track.branch}
              </a>
            </dd>
          </div>
          <div>
            <dt className="inline">Base commit: </dt>
            <dd className="num inline text-foreground">{BASE_SHORT}</dd>
          </div>
          <div>
            <dt className="inline">Setup: </dt>
            <dd className="inline text-foreground">{track.setup}</dd>
          </div>
        </dl>
      </header>

      <Explorer key={track.id} track={track} />

      <div className="mx-auto mt-12 max-w-[1160px]">
        <Writeup key={`writeup-${track.id}`} track={track} />
      </div>
    </main>
  );
}

export function trackHead(id: string) {
  const t = trackById(id);
  const title = `${t.model} — ${t.headline} | Halo Optimization Notes`;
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
