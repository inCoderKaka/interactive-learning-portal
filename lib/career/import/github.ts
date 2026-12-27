// GitHub import (req5 C5): your browser calls GitHub's public REST API directly (no key; 60 requests an hour per IP).
// Repos become project candidates you tick; languages and topics become skill candidates. Which repos come in follows
// careerConfig().github (own repos, forks or not, a minimum star count). Pinned repos need GitHub's GraphQL API, which
// requires a token, so "pinned" falls back to the most-starred repos.

import { reach } from "@/lib/net";
import type { Candidate } from "../types";
import type { CareerConfig } from "../config";

interface Repo { name: string; html_url: string; description: string | null; language: string | null; topics?: string[]; stargazers_count: number; fork: boolean; archived: boolean; homepage: string | null; pushed_at: string; created_at: string }
interface User { login: string; name: string | null; bio: string | null; location: string | null; blog: string | null; html_url: string; public_repos: number }

export interface GithubResult { candidates: Candidate[]; repos: number; kept: number; user: string }

const USER_RE = /^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/?$/;

export function parseGithubUser(input: string): string | null {
  return input.trim().match(USER_RE)?.[1] ?? null;
}

async function gh<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await reach(`https://api.github.com${path}`, { headers: { Accept: "application/vnd.github+json" }, signal });
  if (res.status === 404) throw new Error("No GitHub user with that name.");
  if (res.status === 403 || res.status === 429) throw new Error("GitHub's hourly limit for this network is used up (60 requests an hour without a key). Try again later.");
  if (!res.ok) throw new Error(`GitHub answered ${res.status}.`);
  return res.json() as Promise<T>;
}

export async function readGithub(input: string, cfg: CareerConfig["github"], signal?: AbortSignal): Promise<GithubResult> {
  const login = parseGithubUser(input);
  if (!login) throw new Error("Enter a GitHub username or profile link, like github.com/janedoe.");
  const user = await gh<User>(`/users/${login}`, signal);
  const repos = await gh<Repo[]>(`/users/${login}/repos?per_page=100&sort=pushed&type=owner`, signal);
  const kept = repos
    .filter((r) => !r.archived && (cfg.forks || !r.fork))
    .filter((r) => cfg.include === "all" || r.stargazers_count >= cfg.minStars || (r.description ?? "").length > 20)
    .sort((a, b) => b.stargazers_count - a.stargazers_count || b.pushed_at.localeCompare(a.pushed_at))
    .slice(0, cfg.max);
  const out: Candidate[] = [{ section: "link", data: { label: "GitHub", url: user.html_url } }];
  if (user.name) out.push({ section: "basics", data: { field: "name", value: user.name } });
  if (user.location) out.push({ section: "basics", data: { field: "location", value: user.location } });
  if (user.blog) out.push({ section: "link", data: { label: "Website", url: user.blog } });
  const langs = new Map<string, number>();
  for (const r of kept) {
    const tech = [r.language, ...(r.topics ?? [])].filter((x): x is string => !!x);
    out.push({ section: "project", data: { name: r.name, description: r.description ?? "", url: r.homepage || r.html_url, tech, bullets: [], start: r.created_at.slice(0, 7), stars: r.stargazers_count } });
    if (r.language) langs.set(r.language, (langs.get(r.language) ?? 0) + 1);
  }
  for (const [name] of [...langs].sort((a, b) => b[1] - a[1])) out.push({ section: "skill", data: { name, category: "Languages" } });
  return { candidates: out, repos: repos.length, kept: kept.length, user: user.login };
}
