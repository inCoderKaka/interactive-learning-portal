import type { Metadata, Viewport } from "next";
import { Barlow, Courier_Prime, JetBrains_Mono, Mona_Sans, Young_Serif } from "next/font/google";
import Shell from "@/components/Shell";
import { VISIT_SCRIPT } from "@/lib/visit-script";
import "./globals.css";
import "./looks.css"; // after globals.css: it changes what is set there

const body = Mona_Sans({ variable: "--font-body", subsets: ["latin"], axes: ["wdth"] });
const code = JetBrains_Mono({ variable: "--font-code", subsets: ["latin"] });
// the type of the other site looks (app/looks.css). Not preloaded: a browser only fetches the one it shows
const draft = Barlow({ variable: "--font-draft", subsets: ["latin"], weight: ["500", "600"], preload: false });
const story = Young_Serif({ variable: "--font-story", subsets: ["latin"], weight: "400", preload: false });
const typed = Courier_Prime({ variable: "--font-typed", subsets: ["latin"], weight: ["400", "700"], preload: false });

export const metadata: Metadata = {
  title: "Ascent",
  description: "Lessons, practice, mock interviews, resumes and applications for software engineers, in one place. Look around without an account.",
};
export const viewport: Viewport = { themeColor: "#12191b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" data-accent="ember" data-look="mountain" data-finish="soft" data-pane="open" suppressHydrationWarning className={`${body.variable} ${code.variable} ${draft.variable} ${typed.variable} ${story.variable} antialiased`}>
      <body className="min-h-dvh">
        {/* the saved look, before the first paint (lib/look works it out again once the app is running) */}
        <script dangerouslySetInnerHTML={{ __html: `try{const l=JSON.parse(localStorage.getItem("ascent:look")||"{}"),d=document.documentElement.dataset;let t=l.theme;if(t==="device")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";if(t==="sun"){const n=new Date(),m=n.getHours()*60+n.getMinutes();t=l.sun?(m>=l.sun[0]&&m<l.sun[1]?"light":"dark"):l.now}if(t)d.theme=t;if(l.accent)d.accent=l.accent;if(!/^\\/[pu]\\//.test(location.pathname)){if(l.look)d.look=l.look;if(l.finish)d.finish=l.finish}if(l.pane)d.pane=l.pane}catch{}` }} />
        {/* landing page or Today at "/", decided before the first paint (lib/visit.ts) */}
        <script dangerouslySetInnerHTML={{ __html: VISIT_SCRIPT }} />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
