import { openDB, DBSchema, IDBPDatabase } from "idb";

export interface QueuedMutation {
  id: string;
  type: "create" | "update" | "delete";
  entity: string;
  entityId: string;
  payload: unknown;
  timestamp: number;
  retries: number;
  orgId: string;
}

interface OfflineDB extends DBSchema {
  mutations: {
    key: string;
    value: QueuedMutation;
    indexes: { "by-entity": string; "by-timestamp": number; "by-org": string };
  };
  metadata: {
    key: string;
    value: { key: string; value: unknown };
  };
}

let dbPromise: Promise<IDBPDatabase<OfflineDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<OfflineDB>("omnistock-offline", 1, {
      upgrade(db) {
        const mutationsStore = db.createObjectStore("mutations", { keyPath: "id" });
        mutationsStore.createIndex("by-entity", "entity");
        mutationsStore.createIndex("by-timestamp", "timestamp");
        mutationsStore.createIndex("by-org", "orgId");

        db.createObjectStore("metadata", { keyPath: "key" });
      },
    });
  }
  return dbPromise;
}

export async function enqueueMutation(mutation: Omit<QueuedMutation, "id" | "timestamp" | "retries">): Promise<string> {
  const db = await getDB();
  const id = `${mutation.entity}-${mutation.entityId}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const queued: QueuedMutation = {
    ...mutation,
    id,
    timestamp: Date.now(),
    retries: 0,
  };
  await db.put("mutations", queued);
  return id;
}

export async function getPendingMutations(orgId: string): Promise<QueuedMutation[]> {
  const db = await getDB();
  return db.getAllFromIndex("mutations", "by-org", orgId);
}

export async function getAllPendingMutations(): Promise<QueuedMutation[]> {
  const db = await getDB();
  return db.getAll("mutations");
}

export async function removeMutation(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("mutations", id);
}

export async function incrementRetries(id: string): Promise<void> {
  const db = await getDB();
  const mutation = await db.get("mutations", id);
  if (mutation) {
    mutation.retries += 1;
    await db.put("mutations", mutation);
  }
}

export async function clearOrgMutations(orgId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("mutations", "readwrite");
  const index = tx.store.index("by-org");
  let cursor = await index.openCursor(orgId);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function getPendingCount(orgId: string): Promise<number> {
  const db = await getDB();
  return db.countFromIndex("mutations", "by-org", orgId);
}

export async function setLastSyncTime(orgId: string, timestamp: number): Promise<void> {
  const db = await getDB();
  await db.put("metadata", { key: `lastSync-${orgId}`, value: timestamp });
}

export async function getLastSyncTime(orgId: string): Promise<number | undefined> {
  const db = await getDB();
  const entry = await db.get("metadata", `lastSync-${orgId}`);
  return entry?.value as number | undefined;
}