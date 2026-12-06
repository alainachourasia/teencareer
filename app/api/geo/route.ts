import { isStateCode } from "@/data/us-states";

// Best-effort guess of the visitor's U.S. state, from headers that the hosting
// platform adds. No third-party service is called and nothing is stored.
//   Vercel:     x-vercel-ip-country, x-vercel-ip-country-region
//   Cloudflare: cf-ipcountry, cf-region-code (turn on "Add visitor location
//               headers" in Cloudflare)
// Without one of those hosts (for example on localhost) the answer is null.
export async function GET(request: Request) {
  const headers = request.headers;
  const country = headers.get("x-vercel-ip-country") ?? headers.get("cf-ipcountry");
  const region = (
    headers.get("x-vercel-ip-country-region") ??
    headers.get("cf-region-code") ??
    ""
  ).toUpperCase();

  const state = country === "US" && isStateCode(region) ? region : null;

  return Response.json({ state }, { headers: { "Cache-Control": "private, no-store" } });
}
