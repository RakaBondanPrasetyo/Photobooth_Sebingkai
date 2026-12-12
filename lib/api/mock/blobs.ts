/**
 * Where the mock keeps uploaded files (the stand-in for the backend's storage),
 * so a shared strip and the Memory Wall can show the real picture in a demo.
 * Browser: IndexedDB (strips are too big for localStorage). Elsewhere: memory.
 */
export interface BlobStore {
  put(key: string, blob: Blob): Promise<void>;
  get(key: string): Promise<Blob | null>;
}

export function memoryBlobs(): BlobStore {
  const m = new Map<string, Blob>();
  return {
    put: async (key, blob) => void m.set(key, blob),
    get: async (key) => m.get(key) ?? null,
  };
}

const DB = "photobooth-mock";
const STORE = "blobs";

export function idbBlobs(): BlobStore {
  let opening: Promise<IDBDatabase> | null = null;
  const open = () =>
    (opening ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }));
  const tx = async <T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) => {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const req = run(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  };
  return {
    put: async (key, blob) => void (await tx("readwrite", (s) => s.put(blob, key))),
    get: async (key) => ((await tx("readonly", (s) => s.get(key))) as Blob | undefined) ?? null,
  };
}

export function defaultBlobs(): BlobStore {
  return typeof indexedDB === "undefined" ? memoryBlobs() : idbBlobs();
}
