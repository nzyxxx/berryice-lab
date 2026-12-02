import { Magnetic } from "@/components/lab/motion-play";
import { HomeChannels, type HomeChannelFacts } from "@/components/preview/home-channels";
import { HomeFigureStage } from "@/components/preview/home-figure-stage";
import { HomeFeed } from "@/components/preview/home-feed";
import { HomeReveal } from "@/components/preview/home-reveal";
import type { HomeUpdate } from "@/lib/content/home-feed";
import { profileConfig } from "@/lib/site-config";
import Link from "next/link";

/** 首页：小莓手办和人名是一幅构图，最新动态靠在旁边。 */
export function MediaGallery({ updates, facts }: { updates: readonly HomeUpdate[]; facts: HomeChannelFacts }) {
  return (
    <main id="main" className="relative mx-auto w-full min-w-0 max-w-6xl flex-1 px-5 pb-8 sm:px-6">
      <div aria-hidden className="hero-wash pointer-events-none absolute top-0 -z-10" />
      <div className="grid grid-cols-[minmax(0,max-content)_minmax(11.5rem,1fr)] items-end gap-x-4 gap-y-8 pt-6 lg:grid-cols-12 lg:items-start lg:gap-x-12 lg:pt-14">
        <figure className="col-start-1 row-start-1 w-[8.25rem] min-w-0 sm:w-[10.5rem] lg:col-span-4 lg:row-span-2 lg:w-full">
          <HomeFigureStage />
        </figure>

        <div className="col-start-2 row-start-1 min-w-0 self-center lg:col-span-8 lg:col-start-5 lg:self-start">
          <p className="text-[11px] tracking-[0.16em] text-lab-primary">{profileConfig.latinName}</p>
          <h1 className="mt-3 whitespace-nowrap text-display-hero">{profileConfig.displayName}</h1>
          <p className="mt-3 text-pretty text-sm leading-6 text-lab-ink-muted">{profileConfig.tags.join(" · ")}</p>
          <Magnetic className="mt-5">
            <Link
              href="/dafeiyu?character=xiaomei"
              className="inline-flex min-h-11 items-center rounded-full border border-lab-primary bg-lab-primary px-4 text-sm font-medium tracking-normal text-lab-canvas outline-none transition-[background-color,transform] duration-200 ease-out hover:bg-lab-primary-hover focus-visible:ring-2 focus-visible:ring-lab-primary active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              进小莓的房间
            </Link>
          </Magnetic>
        </div>

        <HomeReveal className="col-span-2 lg:col-span-8 lg:col-start-5">
          <HomeFeed updates={updates} />
        </HomeReveal>
      </div>
      <HomeReveal>
        <HomeChannels facts={facts} />
      </HomeReveal>
    </main>
  );
}
