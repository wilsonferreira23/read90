// Aparência é deste Mac, não da jornada: fica fora do banco e do backup.
const KEY = 'night'
export const isNight = () => localStorage.getItem(KEY) === '1'
export const applyTheme = () => { document.documentElement.classList.toggle('night', isNight()) }
export function setNight(on: boolean) {
  if (on) localStorage.setItem(KEY, '1')
  else localStorage.removeItem(KEY)
  applyTheme()
}
