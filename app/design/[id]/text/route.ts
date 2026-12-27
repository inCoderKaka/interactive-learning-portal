// The whole text of one design question, made when the site is built. lib/designs.ts asks for it: all of them together are 1.5 MB.
import { ALL_DESIGNS } from "@/content/designs/all";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => ALL_DESIGNS.map(({ id }) => ({ id }));

export async function GET(_: Request, { params }: RouteContext<"/design/[id]/text">) {
  const { id } = await params, d = ALL_DESIGNS.find((x) => x.id === id);
  return d ? Response.json(d) : new Response(null, { status: 404 });
}
