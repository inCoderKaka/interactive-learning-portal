// Draws a person (lib/portfolio/person.ts): as a line drawing in two colours, or in full colour. 200 wide, 420 tall.
import "./person.css";
import type { PersonLook } from "@/lib/portfolio/person";

const FRINGE: Partial<Record<PersonLook["hair"], string>> = {
  short: "M66 80C58 44 82 30 106 32C134 32 143 54 134 82C132 68 127 61 120 57C106 63 86 62 77 58C70 62 68 71 66 80Z",
  parted: "M66 84C54 46 82 26 112 31C138 35 143 60 134 86C131 70 125 63 114 53C102 63 84 67 74 65C69 70 67 77 66 84Z",
  long: "M66 86C62 50 84 38 100 44C118 36 138 52 134 86C130 70 118 62 102 52C90 64 74 70 66 86Z", bob: "M65 84C62 48 88 36 100 38C116 34 138 50 135 84C130 74 128 70 126 68C108 72 88 70 74 66C70 70 68 76 65 84Z",
  bun: "M66 80C60 46 84 36 100 37C118 36 140 46 134 80C130 64 118 56 100 55C82 56 70 64 66 80Z", afro: "M65 82C62 58 82 48 100 50C118 48 138 58 135 82C130 68 116 63 100 63C84 63 70 68 65 82Z",
  cap: "M64 72C58 34 142 34 136 72C114 64 86 64 64 72Z", turban: "M60 72C50 38 80 20 102 24C128 18 152 40 140 72C122 54 80 52 60 72Z",
};
const CURLS = [[70, 62, 13], [78, 46, 14], [94, 38, 15], [111, 39, 14], [125, 49, 13], [132, 64, 12], [88, 54, 12], [104, 53, 12], [118, 60, 10]];

export function Person({ look: p, line, ink = "#141414", paper = "#ffffff", accent, wave, talk, className }: { look: PersonLook; /** two colours only */ line?: boolean; ink?: string; paper?: string; /** the top in this colour */ accent?: string; wave?: boolean; talk?: boolean; className?: string }) {
  const dark = !line || ["#1f1a18", "#4a2f20", "#b4492b"].includes(p.hairColour), covered = ["cap", "scarf", "turban"].includes(p.hair), /* then the colour is the cloth’s, not the hair’s */ hair = line ? (dark ? ink : paper) : p.hairColour, skin = line ? paper : p.skin, solid = p.top === "tee" || p.top === "jacket", top = accent ?? (line ? (solid && dark ? ink : paper) : { tee: "#e9e2d3", shirt: "#dfe8f0", hoodie: "#5f6b78", stripes: "#f3eee3", jacket: "#39424c" }[p.top]), mark = line ? (top === ink ? paper : ink) : "rgb(0 0 0 / .32)", sw = line ? 4 : 3, S = { stroke: line ? ink : "rgb(30 20 15 / .78)", strokeWidth: sw, strokeLinejoin: "round" as const, strokeLinecap: "round" as const }, trousers = line ? (dark ? paper : ink) : "#2d3440";
  const back = p.hair === "long" ? <path d="M61 78C54 26 146 26 139 78C139 112 152 140 148 166C128 178 72 178 52 166C48 140 61 112 61 78Z" fill={hair} {...S} /> : p.hair === "bob" ? <path d="M59 78C54 26 146 26 141 78L143 124C130 134 70 134 57 124Z" fill={hair} {...S} /> : p.hair === "afro" ? <circle cx="100" cy="66" r="50" fill={hair} {...S} /> : p.hair === "bun" ? <circle cx="100" cy="28" r="15" fill={hair} {...S} /> : null;
  return (
    <svg viewBox="0 0 200 420" className={className} overflow="visible" aria-hidden>
      {back}
      <path d="M55 284L52 398H91L99 318H101L109 398H148L145 284Z" fill={trousers} {...S} /><path d="M50 396H92V410H42C40 402 44 398 50 396ZM150 396H108V410H158C160 402 156 398 150 396Z" fill={line ? ink : "#1d1d1f"} {...S} />
      <path d="M46 166C32 192 28 232 32 262H50C50 234 55 212 62 192Z" fill={top} {...S} /><circle cx="41" cy="271" r="10" fill={skin} {...S} />
      {wave ? <g className="ps-wave"><path d="M138 160C156 150 166 124 170 96L188 100C187 136 176 172 150 196Z" fill={top} {...S} /><path d="M168 96C162 82 166 70 172 70C174 60 180 60 181 68C186 60 192 64 190 72C196 72 196 84 188 100Z" fill={skin} {...S} /></g> : <><path d="M154 166C168 192 172 232 168 262H150C150 234 145 212 138 192Z" fill={top} {...S} /><circle cx="159" cy="271" r="10" fill={skin} {...S} /></>}
      <path d="M87 118V146C92 154 108 154 113 146V118Z" fill={skin} {...S} />
      <path d="M86 138C66 147 47 149 44 172L53 290H147L156 172C153 149 134 147 114 138C108 150 92 150 86 138Z" fill={top} {...S} />
      {p.top === "stripes" && <g stroke={mark} strokeWidth={line ? 6 : 8} strokeLinecap="butt">{[178, 202, 226, 250, 274].map((y, i) => <path key={y} d={`M${46 + i * 1.7} ${y}H${154 - i * 1.7}`} />)}</g>}
      {p.top === "shirt" && <g fill={top} {...S}><path d="M100 152V290" fill="none" /><path d="M86 138L78 158L98 154ZM114 138L122 158L102 154Z" />{[178, 206, 234, 262].map((y) => <circle key={y} cx="106" cy={y} r="1.6" fill={S.stroke} stroke="none" />)}</g>}
      {p.top === "hoodie" && <g fill="none" {...S} stroke={line && top === ink ? paper : S.stroke}><path d="M84 138C74 154 88 168 100 168C112 168 126 154 116 138" /><path d="M92 167V190M108 167V190" /><path d="M72 266L80 234H120L128 266" /></g>}
      {p.top === "jacket" && <g {...S} stroke={line && top === ink ? paper : S.stroke}><path d="M88 142L100 196L112 142C108 150 92 150 88 142Z" fill={line ? paper : "#efe9dc"} /><path d="M100 196V290" fill="none" /></g>}
      {p.hair !== "scarf" && <path d="M69 82C60 78 58 96 70 98ZM131 82C140 78 142 96 130 98Z" fill={skin} {...S} />}
      <path d="M69 72C68 42 132 42 131 72L130 94C129 118 113 130 100 130C87 130 71 118 70 94Z" fill={skin} {...S} />
      {p.beard && <path d="M70 92C71 120 87 132 100 132C113 132 129 120 130 92C124 106 112 105 100 105C88 105 76 106 70 92Z" fill={covered && !line ? "#2a201b" : hair} {...S} />}
      <g className="ps-eyes"><circle cx="87" cy="87" r="3.4" fill={line ? ink : "#1c1512"} /><circle cx="113" cy="87" r="3.4" fill={line ? ink : "#1c1512"} /></g><path d="M81 77Q87 73 93 76M107 76Q113 73 119 77M101 88L97 101H103" fill="none" {...S} strokeWidth={line ? 3 : 2.6} />
      <path className={talk ? "ps-talk" : undefined} d="M91 112Q100 121 109 112" fill={p.beard ? skin : talk ? "#7d2f28" : "none"} {...S} strokeWidth={line ? 3.4 : 3} />
      {p.glasses && <g fill="none" {...S}><rect x="75" y="78" width="21" height="18" rx="8" /><rect x="104" y="78" width="21" height="18" rx="8" /><path d="M96 86H104" /></g>}
      {p.hair === "curly" ? CURLS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={hair} stroke={line && !dark ? ink : hair} strokeWidth={line && !dark ? 3 : 0} />) : FRINGE[p.hair] && <path d={FRINGE[p.hair]} fill={hair} {...S} />}
      {p.hair === "cap" && <path d="M116 66C132 62 152 64 162 74C148 80 130 78 114 74Z" fill={hair} {...S} />}
      {p.hair === "turban" && <path d="M66 60C84 38 110 34 138 58M74 44C96 30 120 30 140 48" fill="none" {...S} stroke={line ? (dark ? paper : ink) : "rgb(255 255 255 / .4)"} />}
      {p.hair === "scarf" && <path fillRule="evenodd" d="M57 82C48 22 152 22 143 82C143 116 160 140 146 168C126 182 74 182 54 168C40 140 57 116 57 82ZM100 52C80 52 72 66 72 86C72 108 86 126 100 126C114 126 128 108 128 86C128 66 120 52 100 52Z" fill={hair} {...S} />}
    </svg>
  );
}
