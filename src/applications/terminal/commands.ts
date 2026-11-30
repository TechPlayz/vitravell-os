import { formatDesktopClock, readDesktopTime } from '../../system/desktopClock'
import { projectInfo } from '../../system/projectInfo'

const help = [
  'help     List virtual commands',
  'clear    Clear output',
  'echo     Print plain text',
  'date     Show UTC date and time',
  'whoami   Show virtual identity',
  'version  Show Vitravell version',
  'apps     List registered applications',
  'history  Show this terminal session’s commands',
  'about    Show project information',
  'exit     Close the virtual terminal',
  'pwd      Show the current virtual folder',
  'ls       List virtual folder contents',
  'cd       Change virtual directory',
  'mkdir    Create a virtual folder',
  'touch    Create an empty text file',
  'cat      Print a virtual text file',
  'tree     Show a limited folder tree',
  'cp       Copy a virtual entry',
  'mv       Move or rename a virtual entry',
  'rm       Move a virtual entry to the Recycle Bin',
]

type TerminalResult = { kind: 'output'; lines: string[] } | { kind: 'clear' | 'exit' }

export function runVirtualCommand(input: string, history: readonly string[], appNames: () => string[]): TerminalResult {
  const trimmed = input.trimStart()
  const name = trimmed.split(/\s/u, 1)[0].toLowerCase()
  const argument = trimmed.slice(name.length).replace(/^\s/u, '')
  const output = (...lines: string[]): TerminalResult => ({ kind: 'output', lines })

  switch (name) {
    case 'help': return output(...help)
    case 'clear': return { kind: 'clear' }
    case 'echo': return output(argument)
    case 'date': {
      const { date, time } = formatDesktopClock(readDesktopTime())
      return output(`${date} ${time} UTC`)
    }
    case 'whoami': return output(projectInfo.guest)
    case 'version': return output(`${projectInfo.name} ${projectInfo.version}`)
    case 'apps': return output(...appNames())
    case 'history': return output(...history.map((command, index) => `${index + 1}  ${command}`))
    case 'about': return output(projectInfo.name, projectInfo.description, projectInfo.privacy)
    case 'exit': return { kind: 'exit' }
    case '': return output()
    default: return output(`Unknown virtual command: ${name}. Type help for available commands.`)
  }
}
