import { filesystem } from '../../system/filesystem/filesystem'
import { entryNameKey, rootId, textFilename, validName } from '../../system/filesystem/model'
import type { VirtualTree } from '../../system/filesystem/model'

export const filesystemCommands = ['pwd', 'ls', 'cd', 'mkdir', 'touch', 'cat', 'tree', 'cp', 'mv', 'rm'] as const
type Command = (typeof filesystemCommands)[number]
const writes = new Set<Command>(['mkdir', 'touch', 'cp', 'mv', 'rm'])

export function splitVirtualArguments(input: string) {
  const result: string[] = []
  let token = ''
  let quote = ''
  let started = false
  for (const character of input) {
    if (quote) {
      if (character === quote) quote = ''
      else token += character
    } else if (character === '"' || character === "'") {
      quote = character
      started = true
    } else if (/\s/u.test(character)) {
      if (started) result.push(token)
      token = ''
      started = false
    } else {
      started = true
      token += character
    }
  }
  if (quote) throw new Error('Close the quoted virtual filename.')
  if (started) result.push(token)
  return result
}

function parentAndName(tree: VirtualTree, cwd: string, path: string) {
  if (!path || path.endsWith('/')) throw new Error('Supply a virtual filename or folder name.')
  const split = path.lastIndexOf('/')
  const parent = split < 0 ? tree.directory(cwd) : tree.resolve(path.slice(0, split + 1), cwd)
  const name = validName(path.slice(split + 1))
  tree.directory(parent.id)
  return { parent, name }
}

function target(tree: VirtualTree, cwd: string, path: string) {
  if (path.endsWith('/') || path === '.' || path === '..') return { parentId: tree.directory(tree.resolve(path, cwd).id).id }
  const { parent, name } = parentAndName(tree, cwd, path)
  const existing = tree.list(parent.id).find((entry) => entryNameKey(entry.name) === entryNameKey(name))
  return existing?.type === 'directory' ? { parentId: existing.id } : { parentId: parent.id, name }
}

function boundedTree(tree: VirtualTree, id: string) {
  const lines = [tree.path(id)]
  let truncated = false
  function visit(folder: string, depth: number) {
    const entries = tree.list(folder)
    if (depth > 4) { truncated ||= entries.length > 0; return }
    for (const entry of entries) {
      if (lines.length >= 120) { truncated = true; return }
      lines.push(`${'  '.repeat(depth)}${entry.name}${entry.type === 'directory' ? '/' : ''}`)
      if (entry.type === 'directory') visit(entry.id, depth + 1)
    }
  }
  visit(id, 1)
  if (truncated) lines.push('… tree output limited')
  return lines
}

export function executeFilesystemCommand(tree: VirtualTree, command: Command, args: string[], previousCwd: string) {
  let cwd: string
  try { cwd = tree.directory(previousCwd).id } catch { cwd = rootId }
  const minimum = ['pwd', 'ls', 'tree'].includes(command) ? 0 : command === 'cp' || command === 'mv' ? 2 : 1
  const maximum = command === 'pwd' ? 0 : command === 'cp' || command === 'mv' ? 2 : 1
  if (args.length < minimum || args.length > maximum || args.some((arg) => arg.startsWith('-'))) {
    throw new Error('Supply virtual paths only. Options and flags are unavailable.')
  }
  let lines: string[] = []
  const resolve = (path = '.') => tree.resolve(path, cwd)
  switch (command) {
    case 'pwd': lines = [tree.path(cwd)]; break
    case 'cd': cwd = tree.directory(resolve(args[0]).id).id; break
    case 'ls': {
      const entries = tree.list(resolve(args[0]).id)
      lines = entries.length ? entries.slice(0, 160).map((entry) => entry.name + (entry.type === 'directory' ? '/' : '')) : ['(empty folder)']
      if (entries.length > 160) lines.push('… listing output limited')
      break
    }
    case 'tree': lines = boundedTree(tree, resolve(args[0]).id); break
    case 'cat': {
      const text = tree.read(resolve(args[0]).id).content ?? ''
      lines = [text.length > 24_000 ? text.slice(0, 24_000) + '\n… text output limited' : text]
      break
    }
    case 'mkdir': case 'touch': {
      const { parent, name } = parentAndName(tree, cwd, args[0])
      if (command === 'mkdir') tree.create(parent.id, name, 'directory')
      else tree.create(parent.id, textFilename(name), 'file')
      break
    }
    case 'cp': case 'mv': {
      const source = resolve(args[0])
      const destination = target(tree, cwd, args[1])
      tree.transfer([source.id], destination.parentId, command === 'cp' ? 'copy' : 'move', destination.name)
      break
    }
    case 'rm': tree.trash([resolve(args[0]).id]); break
  }
  try { tree.directory(cwd) } catch { cwd = rootId }
  return { cwd, path: tree.path(cwd), lines }
}

export function runFilesystemCommand(input: string, cwd: string, services = filesystem) {
  const name = input.trimStart().split(/\s/u, 1)[0].toLowerCase() as Command
  if (!filesystemCommands.includes(name)) return null
  const [, ...args] = splitVirtualArguments(input)
  const execute = (tree: VirtualTree) => executeFilesystemCommand(tree, name, args, cwd)
  return writes.has(name) ? services.editPaths(execute) : services.read(execute)
}
