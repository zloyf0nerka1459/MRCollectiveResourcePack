import { contextBridge, ipcRenderer } from 'electron';

const electronAPI = {
  saveToken(token: string): Promise<{ ok: boolean; fallback?: boolean }> {
    return ipcRenderer.invoke('token:save', token);
  },
  loadToken(): Promise<string | null> {
    return ipcRenderer.invoke('token:load');
  },
  clearToken(): Promise<void> {
    return ipcRenderer.invoke('token:clear');
  },
  isEncryptionAvailable(): Promise<boolean> {
    return ipcRenderer.invoke('token:encryptionAvailable');
  },
  openExternal(url: string): Promise<void> {
    return ipcRenderer.invoke('shell:openExternal', url);
  },
  onAuthCleared(listener: () => void): () => void {
    const wrapped = (): void => listener();
    ipcRenderer.on('auth:cleared', wrapped);
    return () => {
      ipcRenderer.removeListener('auth:cleared', wrapped);
    };
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type ElectronAPI = typeof electronAPI;
