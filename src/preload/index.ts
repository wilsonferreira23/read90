import { contextBridge, ipcRenderer } from 'electron'
import type { AppEvent, Read90Api } from '../shared/api.ts'

const api: Read90Api = {
  call: (name, input) => ipcRenderer.invoke('read90', name, input),
  on(listener) {
    const forward = (_: unknown, event: AppEvent) => listener(event)
    ipcRenderer.on('read90:event', forward)
    return () => { ipcRenderer.off('read90:event', forward) }
  },
}
contextBridge.exposeInMainWorld('read90', api)
