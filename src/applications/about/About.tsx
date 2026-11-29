import icon from '../../assets/icons/about.svg'
import { windowManager } from '../../state/useWindowManager'
import { projectInfo } from '../../system/projectInfo'
import { WindowFrame } from '../../windows/WindowFrame'
import type { ManagedFrameProps } from '../../windows/WindowFrame'

export function AboutWindow(props: ManagedFrameProps) {
  return (
    <WindowFrame {...props}>
      <div className="native-app about-app">
        <div className="about-app__header">
          <img src={icon} alt="" />
          <div><h2>{projectInfo.name}</h2><p>Version {projectInfo.version}</p></div>
        </div>
        <p>{projectInfo.description}</p>
        <p>Virtual session: {projectInfo.guest}</p>
        <p>{projectInfo.privacy}</p>
        <footer><button className="control-tactile" type="button" data-window-autofocus=""
          onClick={() => windowManager.getState().close(props.window.id)}>OK</button></footer>
      </div>
    </WindowFrame>
  )
}
