import { Menu } from 'electron'

/** Sem recarregar nem ferramentas de desenvolvedor no app distribuído. */
export function installMenu(dev: boolean): void {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Read90', submenu: [
      { role: 'about', label: 'Sobre o Read90' }, { type: 'separator' },
      { role: 'hide', label: 'Ocultar Read90' }, { role: 'hideOthers', label: 'Ocultar outros' }, { role: 'unhide', label: 'Mostrar tudo' },
      { type: 'separator' }, { role: 'quit', label: 'Encerrar Read90' },
    ] },
    { label: 'Editar', submenu: [
      { role: 'undo', label: 'Desfazer' }, { role: 'redo', label: 'Refazer' }, { type: 'separator' },
      { role: 'cut', label: 'Recortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Colar' }, { role: 'selectAll', label: 'Selecionar tudo' },
    ] },
    { label: 'Visualizar', submenu: [
      { role: 'resetZoom', label: 'Tamanho real' }, { role: 'zoomIn', label: 'Ampliar' }, { role: 'zoomOut', label: 'Reduzir' },
      { type: 'separator' }, { role: 'togglefullscreen', label: 'Tela cheia' },
      ...(dev ? [{ role: 'reload' as const, label: 'Recarregar' }, { role: 'toggleDevTools' as const, label: 'Ferramentas de desenvolvimento' }] : []),
    ] },
    { label: 'Janela', submenu: [
      { role: 'minimize', label: 'Minimizar' }, { role: 'zoom', label: 'Zoom' }, { role: 'close', label: 'Fechar' },
    ] },
  ]))
}
