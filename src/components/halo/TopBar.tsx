import { Link } from "@tanstack/react-router";
import { TEAM_LEAD, tracks } from "@/data/tracks";

const tabClass =
  "group inline-flex h-7 shrink-0 items-center gap-1.5 rounded-sm border border-transparent px-2 text-xs text-muted-foreground transition-colors hover:text-foreground";
const activeClass = "!border-primary/50 bg-primary/10 !text-primary";

export function TopBar() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-11 max-w-[1600px] items-center gap-4 px-4">
        <Link to="/" className="num shrink-0 text-[13px] font-semibold tracking-[0.18em] text-foreground">
          HALO X-RAY
        </Link>
        <span className="hidden shrink-0 border-l pl-4 text-xs text-muted-foreground sm:inline">
          Team lead: <span className="num text-foreground">{TEAM_LEAD}</span>
        </span>
        <nav aria-label="Tracks" className="thin-scroll ml-auto flex min-w-0 items-center gap-1 overflow-x-auto">
          <Link to="/" className={tabClass} activeProps={{ className: activeClass }} activeOptions={{ exact: true }}>
            Overview
          </Link>
          {tracks.map((t) => (
            <Link key={t.id} to={t.route} className={tabClass} activeProps={{ className: activeClass }}>
              {t.tab}
              <span
                className={
                  "num rounded-sm border px-1 text-[10px] " +
                  (t.kind === "cpu" ? "border-shared/40 text-shared" : "border-unique/40 text-unique")
                }
              >
                {t.pill}
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
