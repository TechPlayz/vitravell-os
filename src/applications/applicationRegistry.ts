import type { ComponentType } from 'react'
import computer from '../assets/icons/computer.svg'
import documents from '../assets/icons/documents.svg'
import materialPreview from '../assets/icons/material-preview.svg'
import recycleBin from '../assets/icons/recycle-bin.svg'
import notepad from '../assets/icons/notepad.svg'
import calculator from '../assets/icons/calculator.svg'
import terminal from '../assets/icons/terminal.svg'
import about from '../assets/icons/about.svg'
import explorer from '../assets/icons/explorer.svg'
import { useDesktopShell } from '../state/useDesktopShell'
import { windowManager } from '../state/useWindowManager'
import type { Size, WindowLaunchOptions } from '../types/window'
import type { ManagedFrameProps } from '../windows/WindowFrame'
import { MaterialPreviewThumbnail, MaterialPreviewWindow } from './material-preview/MaterialPreview'
import { NotepadWindow } from './notepad/Notepad'
import { CalculatorWindow } from './calculator/Calculator'
import { TerminalWindow } from './terminal/Terminal'
import { AboutWindow } from './about/About'
import { ExplorerWindow } from './explorer/Explorer'
import './native-apps.css'

interface ApplicationEntry {
  id: string
  name: string
  description: string
  icon: string
  category: string
  size: Size
  minimumSize: Size
  desktop?: boolean
  taskbarPin?: boolean
  startPin?: boolean
}

export type Application = ApplicationEntry & (
  | { available: false }
  | { available: true; destination: string }
  | { available: true; singleInstance: boolean; Frame: ComponentType<ManagedFrameProps>; Preview?: ComponentType }
)

const standardSize = { size: { width: 512, height: 320 }, minimumSize: { width: 280, height: 208 } }

export const applications: readonly Application[] = [
  { id: 'computer', name: 'Computer', description: 'Virtual drives and locations', icon: computer, category: 'System', available: true, desktop: true, destination: 'disk', ...standardSize },
  { id: 'documents', name: 'Documents', description: 'Virtual documents', icon: documents, category: 'Folders', available: true, desktop: true, destination: 'documents', ...standardSize },
  { id: 'recycle-bin', name: 'Recycle Bin', description: 'Deleted virtual items', icon: recycleBin, category: 'System', available: true, desktop: true, destination: 'recycle-bin', ...standardSize },
  {
    id: 'material-preview', name: 'Material Preview', description: 'Preview window glass and tint',
    icon: materialPreview, category: 'Utilities', available: true,
    size: { width: 512, height: 256 }, minimumSize: { width: 280, height: 208 },
    singleInstance: true, desktop: true, taskbarPin: true, startPin: true,
    Frame: MaterialPreviewWindow, Preview: MaterialPreviewThumbnail,
  },
  {
    id: 'notepad', name: 'Notepad', description: 'Edit plain text and save a browser-local draft',
    icon: notepad, category: 'Accessories', available: true, singleInstance: true,
    size: { width: 570, height: 405 }, minimumSize: { width: 300, height: 250 }, Frame: NotepadWindow,
  },
  {
    id: 'calculator', name: 'Calculator', description: 'Calculate with basic arithmetic',
    icon: calculator, category: 'Accessories', available: true, singleInstance: true,
    size: { width: 268, height: 365 }, minimumSize: { width: 224, height: 330 }, Frame: CalculatorWindow,
  },
  {
    id: 'terminal', name: 'Vitravell Terminal', description: 'Run built-in virtual commands',
    icon: terminal, category: 'Utilities', available: true, singleInstance: true,
    size: { width: 540, height: 365 }, minimumSize: { width: 300, height: 200 }, Frame: TerminalWindow,
  },
  {
    id: 'about', name: 'About Vitravell', description: 'Project version, virtual session, and privacy information',
    icon: about, category: 'System', available: true, singleInstance: true,
    size: { width: 370, height: 258 }, minimumSize: { width: 270, height: 225 }, Frame: AboutWindow,
  },
  {
    id: 'explorer', name: 'File Explorer', description: 'Browse virtual files on Vitravell Disk',
    icon: explorer, category: 'System', available: true, singleInstance: true,
    size: { width: 760, height: 470 }, minimumSize: { width: 370, height: 280 }, Frame: ExplorerWindow,
  },
  { id: 'pictures', name: 'Pictures', description: 'Virtual pictures folder', icon: explorer, category: 'Folders', available: true, destination: 'pictures', ...standardSize },
]

export function getApplication(id: string) {
  return applications.find((app) => app.id === id)
}

export function findApplications(query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return applications.filter(({ name, description, category }) => {
    const text = `${name} ${description} ${category}`.toLowerCase()
    return terms.every((term) => text.includes(term))
  }).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
}

export type WindowApplication = Extract<Application, { Frame: ComponentType<ManagedFrameProps> }>

export function isWindowApplication(app: Application): app is WindowApplication {
  return 'Frame' in app
}

export function launchOptions(app: WindowApplication): WindowLaunchOptions {
  return {
    applicationId: app.id, title: app.name, size: app.size,
    minimumSize: app.minimumSize, singleInstance: app.singleInstance,
  }
}

export function launchApplication(id: string, data?: Readonly<Record<string, string>>) {
  const app = getApplication(id)
  if (!app?.available) return
  const target = 'destination' in app ? getApplication('explorer') : app
  if (!target || !isWindowApplication(target)) return
  const windowId = windowManager.getState().launch({
    ...launchOptions(target), data: 'destination' in app ? { location: app.destination } : data,
  })
  useDesktopShell.getState().recordLaunch(id)
  return windowId
}
