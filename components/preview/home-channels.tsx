import { homeChannels, type HomeChannelId } from "@/lib/content/home-channels";
import { Gamepad2, Library, ListMusic, PenLine, Sticker, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";

const ICONS: Record<HomeChannelId, LucideIcon> = {
  wiki: Library,
  games: Gamepad2,
  music: ListMusic,
  stickers: Sticker,
  about: UserRound,
  writing: PenLine,
};

const LEAD = new Set<HomeChannelId>(["wiki", "games"]);

/**
 * 知识库和游戏是上排主推，其余四栏是更安静的索引。
 * 哑光底加 1px 发丝线，悬停只换线和底色。
 */
export function HomeChannels() {
  return (
    <nav id="channels" aria-label="栏目" className="mt-16 border-t border-lab-hairline pt-8 lg:mt-20">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {homeChannels.map((channel) => {
          const Icon = ICONS[channel.id];
          const lead = LEAD.has(channel.id);
          return (
            <li key={channel.id} className={lead ? "col-span-2" : "min-w-0"}>
              <Link
                href={channel.href}
                className={`home-card flex h-full min-h-11 flex-col rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-lab-primary ${
                  lead ? "gap-4 p-5 sm:min-h-36" : "gap-3 p-4 sm:min-h-28"
                }`}
              >
                <span className="flex size-11 items-center justify-center rounded-lg border border-lab-hairline text-lab-ink-muted">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium tracking-normal text-lab-ink">{channel.title}</span>
                  <span className={`mt-1 block text-pretty text-xs leading-5 text-lab-ink-tertiary ${lead ? "" : "line-clamp-2"}`}>
                    {channel.description}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
