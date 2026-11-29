import guestIcon from '../assets/icons/guest.svg'

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  return (
    <div className="lock-screen">
      <div className="guest-profile">
        <img src={guestIcon} alt="" />
        <span>Guest</span>
      </div>
      <button type="button" className="control-tactile" data-overlay-focus="" onClick={onUnlock}>Unlock</button>
    </div>
  )
}

export function RestartConfirmation({ onCancel, onRestart }: { onCancel: () => void; onRestart: () => void }) {
  return (
    <>
      <header className="flyout-heading"><h2>Restart Vitravell?</h2></header>
      <div className="flyout-content material-content">
        <p>Open windows will close and unsaved changes will be discarded. Saved preferences and drafts will be kept.</p>
        <div className="flyout-actions">
          <button type="button" className="control-tactile" data-overlay-focus="" onClick={onCancel}>Cancel</button>
          <button type="button" className="control-tactile" onClick={onRestart}>Restart</button>
        </div>
      </div>
    </>
  )
}
