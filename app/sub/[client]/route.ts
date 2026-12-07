import { handleSubscription } from "@/lib/sub/handle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

/** 私有订阅地址。没有页面，不进导航。 */
export async function GET(request: Request, context: { params: Promise<{ client: string }> }) {
  const { client } = await context.params;
  return handleSubscription(request, client);
}
