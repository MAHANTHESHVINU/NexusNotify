export default function Header() {
  return (
    <header className="dashboard-header">
      <div>
        <div className="brand-mark">NexusNotify / Intelligence desk</div>
        <h1 className="dashboard-title">Notification intelligence</h1>
        <p className="dashboard-subtitle">A considered view of message decisions, confidence, and supporting evidence.</p>
      </div>
      <div className="header-status"><span className="status-dot" /> System active</div>
    </header>
  );
}
