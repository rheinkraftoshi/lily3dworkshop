export const MAX_IMPORTED_ASSETS = 40;
export const MAX_IMPORTED_TOTAL_BYTES = 256 * 1024 * 1024;

export interface StoredBlob {
  bytes: Uint8Array;
  contentType: string;
}

/**
 * In-memory storage for the model files imported on the server (over MCP).
 * Like the rest of ServerSceneStore, it is lost when the server restarts.
 */
export class ImportedAssetBlobStore {
  private blobs = new Map<string, StoredBlob>();
  private totalBytes = 0;

  /** Returns a human-readable reason if a new blob of this size cannot be stored, otherwise null. */
  checkCapacity(byteLength: number): string | null {
    if (this.blobs.size >= MAX_IMPORTED_ASSETS) {
      return `The imported asset library is full (${MAX_IMPORTED_ASSETS} models).`;
    }
    if (this.totalBytes + byteLength > MAX_IMPORTED_TOTAL_BYTES) {
      return `Importing this file would exceed the ${Math.round(MAX_IMPORTED_TOTAL_BYTES / 1024 / 1024)} MB library limit.`;
    }
    return null;
  }

  set(id: string, bytes: Uint8Array, contentType: string): void {
    const previous = this.blobs.get(id);
    if (previous) this.totalBytes -= previous.bytes.byteLength;
    this.blobs.set(id, { bytes, contentType });
    this.totalBytes += bytes.byteLength;
  }

  get(id: string): StoredBlob | undefined {
    return this.blobs.get(id);
  }
}
