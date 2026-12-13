import { Link } from "@tanstack/react-router";
import { TEAM_LEAD, tracks } from "@/data/tracks";

const linkClass =
  "inline-flex h-12 shrink-0 items-center border-b-2 border-transparent px-1 text-[13px] text-muted-foreground transition-colors hover:text-foreground";
const activeClass = "!border-primary !text-foreground font-medium";

export function TopBar() {
  return (
    <header className="sticky top-0 z-40 overflow-x-clip border-b bg-background">
      <div className="mx-auto flex h-12 max-w-[1440px] items-center gap-4 px-4 sm:gap-6 sm:px-6">
        <Link to="/" className="font-serif-display shrink-0 text-[16px] font-semibold tracking-[-0.01em] text-foreground">
          Halo Optimization Notes
        </Link>
        <span className="hidden shrink-0 text-xs text-muted-foreground md:inline">
          Team lead: <span className="num text-foreground">{TEAM_LEAD}</span>
        </span>
        <nav aria-label="Tracks" className="thin-scroll ml-auto flex min-w-0 items-center gap-5 overflow-x-auto">
          <Link to="/" className={linkClass} activeProps={{ className: activeClass }} activeOptions={{ exact: true }}>
            Overview
          </Link>
          {tracks.map((t) => (
            <Link key={t.id} to={t.route} className={linkClass} activeProps={{ className: activeClass }}>
              <span>{t.tab}</span>
              <span className="num ml-1.5 text-[11px] text-muted-foreground">{t.pill}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
