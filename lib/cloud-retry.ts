"use client";
import { retryQueue, type Write } from "./retry";
import { useStore } from "./store";

const queue = retryQueue((m) => useStore.setState({ syncError: m }));

/** Save to the cloud for the signed-in account, and keep trying if it fails. Dropped if that account signs out. */
export function saveCloud(key: string, write: () => PromiseLike<{ error: { message: string } | null } | void | undefined>) {
  const uid = useStore.getState().user?.id;
  if (!uid) return Promise.resolve();
  const w: Write = async () => (useStore.getState().user?.id === uid ? (await write())?.error?.message : null);
  return queue.run(key, w);
}
export const dropCloudSaves = () => queue.clear();

if (typeof window !== "undefined") {
  window.addEventListener("online", () => void queue.now());
  document.addEventListener("visibilitychange", () => { if (!document.hidden) void queue.now(); });
}
