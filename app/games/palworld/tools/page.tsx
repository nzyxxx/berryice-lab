import { PageContainer } from "@/components/lab/page-container";
import { PageShell } from "@/components/lab/page-shell";
import { PalworldTools } from "@/components/palworld/palworld-tools";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "帕鲁工具",
  description: "幻兽帕鲁的配种、词条、属性和工作适性。",
};

type PageProps = {
  searchParams: Promise<{ tab?: string | string[] }>;
};

export default async function PalworldToolsPage({ searchParams }: PageProps) {
  const raw = await searchParams;
  const tab = Array.isArray(raw.tab) ? raw.tab[0] ?? "" : raw.tab ?? "";

  return (
    <PageShell backHref="/games/palworld" backLabel="幻兽帕鲁">
      <PageContainer>
        <PalworldTools initialTab={tab} />
      </PageContainer>
    </PageShell>
  );
}
