export interface Point {
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
}

export interface WindowBounds extends Point, Size {}

export type SnapMode = 'left' | 'right' | 'maximized'
export type WindowMode = 'normal' | SnapMode
export type ResizeEdge = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw'

export interface WindowLaunchOptions {
  applicationId: string
  title: string
  size: Size
  minimumSize: Size
  singleInstance?: boolean
  data?: Readonly<Record<string, string>>
}

export interface ManagedWindow {
  id: string
  applicationId: string
  title: string
  normalBounds: WindowBounds
  minimumSize: Size
  mode: WindowMode
  minimized: boolean
  launchRequest?: { sequence: number; data: Readonly<Record<string, string>> }
}
