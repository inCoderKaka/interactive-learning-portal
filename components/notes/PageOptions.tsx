import { AREAS, TOPICS, subsOf } from "@/content";

/** <option>s for every lesson page, each chapter's own pages set in under it */
export const PageOptions = () => <>{AREAS.map((a) => <optgroup key={a.id} label={a.name}>{TOPICS.filter((t) => t.area === a.id).flatMap((t) => [t, ...subsOf(t.id)]).map((t) => <option key={t.id} value={t.id}>{t.chapter ? `\u2003${t.title}` : t.title}</option>)}</optgroup>)}</>;
