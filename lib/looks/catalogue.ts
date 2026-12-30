// Everything people can choose between: which home page they get, how the site looks, how a portfolio looks, and the colours of each. The admin page
// (/admin) decides which of these everyone else sees. Pure data, so tests and server code can read it.
//
// Adding one: an entry here, and a migration that inserts its row in `look_options` (switched off, so admins can try it
// first). lib/looks/catalogue.test.ts fails until both are there.
import { ACCENTS, PALETTES } from "./palettes.ts";

export const KINDS = ["home-page", "career-day", "site-look", "site-finish", "site-palette", "portfolio-design", "portfolio-palette", "project-preview", "drawing-system", "drawing-calls", "drawing-states", "drawing-data"] as const;
export type Kind = (typeof KINDS)[number];
/** swatch: [on dark, on light] for the site, [the colour] for portfolios */
export interface Choice { id: string; name: string; hint?: string; swatch?: string[] }

export const CATALOGUE: Record<Kind, Choice[]> = {
  "home-page": [
    { id: "pickup", name: "Pick up", hint: "How today stands in Learn and in Career first, then your numbers, what needs you, and a way into every part of Ascent." },
    { id: "climb", name: "Progress", hint: "How far you’ve come: your climb as a ridge, with the plan’s way ahead, a calendar of your days and what you’re close to." },
    { id: "places", name: "Launchpad", hint: "Every part of both mountains by name, with what is going on in each. Few numbers." },
    { id: "daily", name: "Something new", hint: "A question, a lesson, a company and a game you haven’t opened, different every day." },
  ],
  "career-day": [
    { id: "step", name: "One next step", hint: "The single thing to do next on the mountain, then the week in a strip, what else needs them, and new jobs." },
    { id: "week", name: "The week first", hint: "Seven columns, Monday to Sunday: what was sent, what is booked and how many to send on each day." },
    { id: "since", name: "Since last time", hint: "Everything that happened since their last visit in one list: new jobs, replies due, interviews." },
  ],
  "site-look": [
    { id: "mountain", name: "Mountain", hint: "Learn and Career as two mountains, under a sky with a sun and a moon." },
    { id: "blueprint", name: "Blueprint", hint: "The same mountains as a drawing: warm paper by day, deep blue by night. Point at a slope to see its height all the way round." },
    { id: "desk", name: "Paper desk", hint: "A folded survey map pinned to a cork board, typed pages and pins. A window by day, a lamp by night." },
    { id: "train", name: "Night train", hint: "A travel poster: black ridges, one strong colour, heavy lettering, and a lit train on every trail you have walked." },
    { id: "village", name: "Village", hint: "A picture-book hillside with a house for every page. Its windows light up once the page is finished." },
  ],
  // the values of each are in app/controls.css
  "site-finish": [
    { id: "soft", name: "Soft", hint: "Matte and rounded. What you can press stands up a little, and what you type into is pressed in." },
    { id: "glass", name: "Glass", hint: "Clear and thick, lit from above, with the mountain showing through." },
    { id: "keys", name: "Keys", hint: "Glossy and solid, with an edge underneath. A button goes all the way down when you press it." },
    { id: "glow", name: "Glow", hint: "Thin lines that light up where you point." },
    { id: "flat", name: "Flat", hint: "No lines and no shadows: plain fills and one solid colour." },
  ],
  "site-palette": [...ACCENTS.map(([id, name, dark, light]) => ({ id, name, swatch: [dark, light] })), ...PALETTES.map((p) => ({ id: p.id, name: p.name, hint: p.hint, swatch: [p.dark.fill, p.light.fill] }))],
  "portfolio-design": [
    { id: "split", name: "Split", hint: "A fixed column with your name and sections; content scrolls beside it. Calm even with a lot to show." },
    { id: "column", name: "Column", hint: "One narrow column, text first, one line per entry. Minimal." },
    { id: "editorial", name: "Editorial", hint: "A large serif name, numbered sections, wide margins. A magazine feel." },
    { id: "gallery", name: "Gallery", hint: "Projects first, as a grid of cards. For project-heavy and design-minded work." },
    { id: "doors", name: "Doors", hint: "Your roles on a flip calendar, a coloured door for each section, and the years counting back beside your experience." },
    { id: "folders", name: "Folders and crowd", hint: "Your role in giant letters, projects as folders, experience along a winding line, and a drawn crowd walking past you at the end." },
    { id: "computer", name: "Old computer", hint: "A desktop from around 2001: your sections are windows to open and drag, with a start menu, a small game, and everything on one page for people in a hurry." },
    { id: "meet", name: "Meet me", hint: "A drawn version of you waves, says hello and introduces each section. They only speak out loud when clicked." },
    { id: "typewriter", name: "Typewriter", hint: "Your page comes out of a typewriter as visitors scroll, and at the end they can type you a letter." },
    { id: "planets", name: "Planets", hint: "Your projects as planets around a star. Visitors fly to one to read about it. By day the sky is an engraved star atlas." },
    { id: "journey", name: "Journey", hint: "Your career as one walk up a mountain, from your first job in the valley to the summit. The drawn you does the walking." },
    { id: "room", name: "The room", hint: "A 3D room: projects on a board, jobs as badges, and a working old computer on the desk. The lamp and the radio work, too." },
  ],
  "portfolio-palette": [
    { id: "cobalt", name: "Cobalt", swatch: ["#3d63dd"] }, { id: "pine", name: "Pine", swatch: ["#2f7d6d"] }, { id: "clay", name: "Clay", swatch: ["#b4532a"] },
    { id: "violet", name: "Violet", swatch: ["#8a4fd8"] }, { id: "berry", name: "Berry", swatch: ["#c2185b"] }, { id: "graphite", name: "Graphite", swatch: ["#3f3f46"] },
  ],
  "project-preview": [ // lib/portfolio/shows: several can be on, and there is no starting choice
    { id: "screens", name: "Screens", hint: "Pictures of the app, uploaded or taken from its address, in a window or a phone." },
    { id: "live", name: "Live site", hint: "The real site, running inside the portfolio where the site allows it." },
    { id: "api", name: "Try the API", hint: "Example requests visitors can change and send. They see a saved answer when the API is asleep." },
    { id: "results", name: "Results", hint: "Training curves, benchmarks and scores, from a CSV, JSON or Markdown table." },
    { id: "design", name: "System design", hint: "High-level and low-level design pages, with drawings visitors can walk through." },
    { id: "ai", name: "AI architecture", hint: "Which models, how a request flows through them, and how quality is checked." },
    { id: "example", name: "Input and output", hint: "A real input beside what came out: text, code, a picture or a recording." },
    { id: "terminal", name: "Terminal", hint: "Commands and what they printed, replayed line by line." },
    { id: "video", name: "Video", hint: "A demo from YouTube, Loom or Vimeo, or a video file." },
  ],
  // how the drawings on design pages look (lib/portfolio/shows/drawings.ts), one list for each kind of drawing
  "drawing-system": [
    { id: "plain", name: "Clean", hint: "Boxes and arrows in the portfolio's own colours." },
    { id: "signal", name: "Signal", hint: "A dark panel with thin bright lines and an icon for each kind of part. Dark in light portfolios too." },
    { id: "tiles", name: "Tiles", hint: "Blocks standing on a floor, seen at an angle: databases as discs, queues as trays. Up to 24 parts." },
    { id: "layers", name: "Layers", hint: "The system taken apart into floors stacked one above the other, with the names beside them. Best with groups." },
  ],
  "drawing-calls": [
    { id: "plain", name: "Ladder", hint: "The classic sequence diagram: one column for each part, messages from top to bottom." },
    { id: "signal", name: "Signal", hint: "The ladder on a dark panel, with numbered steps and icons." },
    { id: "stage", name: "Stage", hint: "One message at a time, in large type, travelling between the parts. Up to 8 parts." },
    { id: "trace", name: "Trace", hint: "Every call as a bar, one inside the other, the way monitoring tools show a request." },
  ],
  "drawing-states": [
    { id: "plain", name: "Chart", hint: "States as boxes, with an arrow for each change." },
    { id: "signal", name: "Signal", hint: "The chart on a dark panel, with bright lines." },
    { id: "orbit", name: "Orbit", hint: "A machine visitors can run: the states stand in a ring, and buttons show what can happen next. Up to 12 states." },
    { id: "transit", name: "Transit", hint: "Like a metro map: the usual way through is one thick line, everything else branches off it. Up to 24 states." },
  ],
  "drawing-data": [
    { id: "plain", name: "Tables", hint: "Each table with its fields, and a line for each relation." },
    { id: "signal", name: "Signal", hint: "The tables on a dark panel." },
    { id: "keys", name: "Keys", hint: "Coloured tables, with every line running from the exact field to the key it points at." },
    { id: "focus", name: "Focus", hint: "One table at a time, with the ones it is tied to on either side. Good for many tables and small screens." },
  ],
};

/** one row of `look_options`. plan: the plan it will need one day; nothing reads it yet */
export interface Option { kind: Kind; id: string; enabled: boolean; is_default: boolean; plan: string | null }
export const FIRST: Record<Kind, string> = { "home-page": "pickup", "career-day": "step", "site-look": "mountain", "site-finish": "soft", "site-palette": "ember", "portfolio-design": "split", "portfolio-palette": "cobalt", "project-preview": "", "drawing-system": "plain", "drawing-calls": "plain", "drawing-states": "plain", "drawing-data": "plain" };
/** kinds with one answer for everybody: the default is what people get, and nobody picks another */
export const ONE: ReadonlySet<Kind> = new Set<Kind>(["career-day"]);
/** kinds people use several of at once, so none of them is the default */
export const MANY: ReadonlySet<Kind> = new Set<Kind>(["project-preview"]);

const rowOf = (rows: Option[] | null, kind: Kind, id: string) => rows?.find((r) => r.kind === kind && r.id === id);
/** can everyone pick it? Until the list has been fetched once, only the starting choice is certain */
export const isOn = (rows: Option[] | null, kind: Kind, id: string) => rowOf(rows, kind, id)?.enabled ?? id === FIRST[kind];
/** what someone who never chose gets */
export const defaultOf = (rows: Option[] | null, kind: Kind) => { const id = rows?.find((r) => r.kind === kind && r.is_default)?.id; return CATALOGUE[kind].some((c) => c.id === id) ? id! : FIRST[kind]; };
/** what this person can pick: whatever is on, everything for an admin, and always the one they already use. The default comes first */
export function choicesFor(rows: Option[] | null, kind: Kind, admin: boolean, using?: string | null): (Choice & { on: boolean })[] {
  const first = defaultOf(rows, kind); return CATALOGUE[kind].map((c) => ({ ...c, on: isOn(rows, kind, c.id) })).filter((c) => c.on || admin || c.id === using).sort((a, b) => Number(b.id === first) - Number(a.id === first));
}
