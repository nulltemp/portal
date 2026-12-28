import { absoluteUrl } from "../data/site.ts";

export function GET() {
  return new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl("/sitemap.xml")}\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } }
  );
}
