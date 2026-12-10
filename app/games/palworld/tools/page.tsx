import { PageContainer } from "@/components/lab/page-container";
import { PageShell } from "@/components/lab/page-shell";
import { PalworldTools } from "@/components/palworld/palworld-tools";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "帕鲁图鉴",
  description: "先查幻兽帕鲁的图鉴，再对比、配种、看词条、构筑和排据点。",
};

type PageProps = {
  searchParams: Promise<{
    tab?: string | string[];
    pal?: string | string[];
    ids?: string | string[];
    target?: string | string[];
    trait?: string | string[];
    q?: string | string[];
    plan?: string | string[];
  }>;
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function PalworldToolsPage({ searchParams }: PageProps) {
  const raw = await searchParams;
  return (
    <PageShell backHref="/games/palworld" backLabel="幻兽帕鲁" hideFooter>
      <PageContainer className="pb-0">
        <PalworldTools
          initial={{
            tab: first(raw.tab),
            pal: first(raw.pal),
            ids: first(raw.ids),
            target: first(raw.target),
            trait: first(raw.trait),
            q: first(raw.q),
            plan: first(raw.plan),
          }}
        />
      </PageContainer>
    </PageShell>
  );
}
