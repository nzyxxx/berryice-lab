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

export type HomeChannelFacts = {
  /** 知识库公开笔记篇数。0 就写「暂无」，不编一个数。 */
  wikiNotes: number;
  /** `PUBLIC_GAMES` 的长度。 */
  games: number;
};

function leadMeta(id: HomeChannelId, facts: HomeChannelFacts): string | null {
  if (id === "wiki") return facts.wikiNotes > 0 ? `${facts.wikiNotes} 篇公开` : "暂无公开笔记";
  if (id === "games") return `${facts.games} 款在册`;
  return null;
}

/**
 * 知识库和游戏是上排主推，其余四栏是更安静的索引。
 * 宽卡的箭头和角标用真实计数，不填假数据。
 */
export function HomeChannels({ facts }: { facts: HomeChannelFacts }) {
  return (
    <nav id="channels" aria-label="栏目" className="mt-16 border-t border-lab-hairline pt-8 lg:mt-20">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {homeChannels.map((channel) => {
          const Icon = ICONS[channel.id];
          const lead = LEAD.has(channel.id);
          const meta = lead ? leadMeta(channel.id, facts) : null;
          return (
            <li key={channel.id} className={lead ? "col-span-2" : "min-w-0"}>
              <Link
                href={channel.href}
                className={`home-card flex h-full min-h-11 flex-col rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-lab-primary ${
                  lead ? "relative min-h-40 gap-0 p-5 sm:min-h-44" : "gap-3 p-4 sm:min-h-28"
                }`}
              >
                {lead ? (
                  <span aria-hidden className="home-card-arrow absolute top-5 right-5 text-sm text-lab-ink-tertiary">
                    →
                  </span>
                ) : null}
                <span className="flex size-11 items-center justify-center rounded-lg border border-lab-hairline text-lab-ink-muted">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <span className={`min-w-0 ${lead ? "mt-4 pr-8" : ""}`}>
                  <span className="block text-[15px] font-medium tracking-normal text-lab-ink">{channel.title}</span>
                  <span className={`mt-1 block text-pretty text-xs leading-5 text-lab-ink-tertiary ${lead ? "" : "line-clamp-2"}`}>
                    {channel.description}
                  </span>
                </span>
                {meta ? (
                  <span className="mt-6 self-end font-mono text-xs tabular-nums tracking-normal text-lab-ink-tertiary">{meta}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
