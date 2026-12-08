import { ensureSeed } from "@/db/seed";
import { Storefront } from "@/components/storefront";
import { CATEGORIES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  await ensureSeed();
  const params = await searchParams;
  const category = CATEGORIES.includes(
    params.category as (typeof CATEGORIES)[number],
  )
    ? params.category!
    : "All";
  return (
    <Storefront initialQuery={params.q ?? ""} initialCategory={category} />
  );
}
