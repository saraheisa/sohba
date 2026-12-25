import { getDailyAyah } from "@/modules/khawater/application/use-cases/daily-ayah";
import { openRoute } from "@/modules/khawater/interface/guards";
import { handle, json } from "@/modules/khawater/interface/http";

/** Today's ayah with its recitation; the client player asks for it when it starts. */
export async function GET(request: Request) {
  const route = openRoute(request);
  if (route instanceof Response) return route;
  return handle(async () => json({ ok: true, dailyAyah: await getDailyAyah(route.deps) }));
}
