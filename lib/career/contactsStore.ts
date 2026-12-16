"use client";
// Contacts (req8 feature 7), stored like every Career table: IndexedDB first, mirrored to the contacts table. Deleting
// a contact really deletes it (here and in the cloud) and clears it from your jobs.

import { createSynced } from "./synced";
import { newId } from "./types";
import { useApplications } from "./apply/store";
import type { Contact } from "./referrals";

export const useContacts = createSynced<Contact>({ db: "ascent-contacts", store: "contacts", stores: ["contacts"], table: "contacts", toRow: () => ({}) });

export function addContact(c: Omit<Contact, "id" | "updated">): Contact {
  const row: Contact = { ...c, id: newId(), updated: Date.now() };
  useContacts.getState().write([row]);
  return row;
}
export const saveContact = (c: Contact) => useContacts.getState().write([{ ...c, updated: Date.now() }]);

export async function deleteContact(id: string) {
  const A = useApplications.getState();
  const touched = Object.values(A.rows).filter((a) => a.referral?.contactId === id).map((a) => ({ ...a, referral: undefined, updated: Date.now() }));
  if (touched.length) A.write(touched);
  await useContacts.getState().remove([id]);
}
