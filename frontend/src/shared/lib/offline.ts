import { useSyncExternalStore } from 'react';
import { openDB, type DBSchema } from 'idb';
import type { Schema } from '@/shared/api/client';

type Identity = Pick<Schema['Session'], 'user' | 'expiresAt'>;

export type LocalDraft = {
  input: Schema['WorkoutCreate'];
  revision?: number;
  pendingCreate?: Schema['WorkoutCreate'];
  dirty: boolean;
  updated: number;
};

interface RidgeDB extends DBSchema {
  identity: { key: 'last'; value: Identity };
  catalogs: { key: string; value: Schema['Exercise'][] };
  drafts: { key: [string, string]; value: LocalDraft };
}

const blockedOwners = new Set<string>();
export function allowLocalAccount(owner: string) {
  blockedOwners.delete(owner);
}

let database: ReturnType<typeof openDB<RidgeDB>> | undefined;
function db() {
  if (!database) {
    database = openDB<RidgeDB>('ridge-local', 1, {
      upgrade(value) {
        value.createObjectStore('identity');
        value.createObjectStore('catalogs');
        value.createObjectStore('drafts');
      },
    }).catch((error) => {
      database = undefined;
      throw error;
    });
  }
  return database;
}

function owned(owner: string) {
  return IDBKeyRange.bound([owner, ''], [owner, '\uffff']);
}

export async function readIdentity() {
  const identity = await (await db()).get('identity', 'last');
  return identity && Date.parse(identity.expiresAt) > Date.now() ? identity : undefined;
}

export async function writeIdentity(identity: Identity) {
  const database = await db();
  if (blockedOwners.has(identity.user.id)) return;
  await database.put('identity', { user: identity.user, expiresAt: identity.expiresAt }, 'last');
}

export async function forgetIdentity() {
  await (await db()).delete('identity', 'last');
}

export async function readCatalog(owner: string) {
  return (await db()).get('catalogs', owner);
}

export async function writeCatalog(owner: string, catalog: Schema['Exercise'][]) {
  const database = await db();
  if (!blockedOwners.has(owner)) await database.put('catalogs', catalog, owner);
}

export async function readDraft(owner: string, id: string) {
  return (await db()).get('drafts', [owner, id]);
}

export async function writeDraft(owner: string, draft: LocalDraft) {
  const database = await db();
  if (!blockedOwners.has(owner)) await database.put('drafts', draft, [owner, draft.input.id]);
}

export async function listDrafts(owner: string) {
  const drafts = await (await db()).getAll('drafts', owned(owner));
  return drafts.sort((a, b) => b.updated - a.updated);
}

export async function forgetDraft(owner: string, id: string) {
  await (await db()).delete('drafts', [owner, id]);
}

export async function clearLocalAccount(owner: string) {
  blockedOwners.add(owner);
  const tx = (await db()).transaction(['identity', 'catalogs', 'drafts'], 'readwrite');
  const identity = await tx.objectStore('identity').get('last');
  if (identity?.user.id === owner) await tx.objectStore('identity').delete('last');
  await tx.objectStore('catalogs').delete(owner);
  await tx.objectStore('drafts').delete(owned(owner));
  await tx.done;
}

function events(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

export function useOnline() {
  return useSyncExternalStore(events, () => navigator.onLine, () => true);
}
