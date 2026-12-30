// Janela Electron mínima para abrir a prévia no mesmo Chromium do aplicativo.
import { BrowserWindow, app } from 'electron'

app.commandLine.appendSwitch('force-device-scale-factor', '1')
// Sem ícone no Dock nem foco: a prévia roda escondida.
app.setActivationPolicy?.('accessory')
app.setPath('userData', process.env.VISUAL_USER_DATA)
app.whenReady().then(() => {
  const win = new BrowserWindow({ show: false, width: 1586, height: 992, webPreferences: { sandbox: true, backgroundThrottling: false } })
  // Nenhum som no Mac de quem trabalha.
  win.webContents.setAudioMuted(true)
  return win.loadURL('about:blank')
})
