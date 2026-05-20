export interface ElectronAPI {
  saveToken(token: string): Promise<{ ok: boolean; fallback?: boolean }>;
  loadToken(): Promise<string | null>;
  clearToken(): Promise<void>;
  isEncryptionAvailable(): Promise<boolean>;
  openExternal(url: string): Promise<void>;
  onAuthCleared(listener: () => void): () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
