import { ok, route } from "@/lib/api";
import { clearSession } from "@/lib/auth";

export async function POST() {
  return route(async () => {
    await clearSession();
    return ok({ success: true });
  });
}
