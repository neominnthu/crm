export interface CacheEntry<T> {
  data: T;
  expires: number;
}

export class SchemaCache {
  private cache = new Map<string, CacheEntry<any>>();
  private db: IDBDatabase | null = null;
  private readonly DB_NAME = 'crm-schema-cache';
  private readonly STORE_NAME = 'schemas';
  private readonly DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    this.initializeIndexedDB();
  }

  /**
   * Initialize IndexedDB for large schema storage
   */
  private initializeIndexedDB(): void {
    if (!('indexedDB' in window)) {
      console.warn('IndexedDB not available, using memory cache only');
      return;
    }

    const request = indexedDB.open(this.DB_NAME, 1);

    request.onerror = () => {
      console.error('IndexedDB initialization failed');
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(this.STORE_NAME)) {
        db.createObjectStore(this.STORE_NAME);
      }
    };

    request.onsuccess = () => {
      this.db = request.result;
    };
  }

  /**
   * Get from cache (memory first, then IndexedDB)
   */
  async get(key: string): Promise<any | null> {
    // Check memory cache first
    const entry = this.cache.get(key);
    if (entry && entry.expires > Date.now()) {
      return entry.data;
    }

    // Remove expired entry
    if (entry) {
      this.cache.delete(key);
    }

    // Check IndexedDB
    if (this.db) {
      return new Promise((resolve) => {
        try {
          const transaction = this.db!.transaction([this.STORE_NAME], 'readonly');
          const store = transaction.objectStore(this.STORE_NAME);
          const request = store.get(key);

          request.onsuccess = () => {
            const cached = request.result as CacheEntry<any> | undefined;
            if (cached && cached.expires > Date.now()) {
              resolve(cached.data);
            } else {
              resolve(null);
            }
          };

          request.onerror = () => {
            resolve(null);
          };
        } catch {
          resolve(null);
        }
      });
    }

    return null;
  }

  /**
   * Set in cache (memory + IndexedDB if large)
   */
  async set(key: string, data: any, ttl: number = this.DEFAULT_TTL): Promise<void> {
    const expires = Date.now() + ttl;
    const entry: CacheEntry<any> = { data, expires };

    // Always store in memory
    this.cache.set(key, entry);

    // Store in IndexedDB if available and data is large
    const dataSize = JSON.stringify(data).length;
    if (this.db && dataSize > 10000) {
      return new Promise((resolve) => {
        try {
          const transaction = this.db!.transaction([this.STORE_NAME], 'readwrite');
          const store = transaction.objectStore(this.STORE_NAME);
          store.put(entry, key);

          transaction.oncomplete = () => resolve();
          transaction.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
  }

  /**
   * Clear specific key or entire cache
   */
  async clear(key?: string): Promise<void> {
    if (key) {
      this.cache.delete(key);

      if (this.db) {
        return new Promise((resolve) => {
          try {
            const transaction = this.db!.transaction([this.STORE_NAME], 'readwrite');
            const store = transaction.objectStore(this.STORE_NAME);
            store.delete(key);

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => resolve();
          } catch {
            resolve();
          }
        });
      }
    } else {
      this.cache.clear();

      if (this.db) {
        return new Promise((resolve) => {
          try {
            const transaction = this.db!.transaction([this.STORE_NAME], 'readwrite');
            const store = transaction.objectStore(this.STORE_NAME);
            store.clear();

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => resolve();
          } catch {
            resolve();
          }
        });
      }
    }
  }

  /**
   * Get cache stats
   */
  getStats(): { memorySize: number; keys: string[] } {
    return {
      memorySize: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

export const schemaCache = new SchemaCache();
