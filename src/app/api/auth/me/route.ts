import { ok, route } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  return route(async () => ok(await getCurrentUser()));
}
