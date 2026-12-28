import { BANCOS_RANKED } from "@/lib/preguntasRanked";

export function GET() {
  return Response.json(Object.values(BANCOS_RANKED).flat(), {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
