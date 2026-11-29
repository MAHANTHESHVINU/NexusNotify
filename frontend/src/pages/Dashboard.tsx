import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, Bell, BellRing, ChevronRight, CircleHelp, Command, Database, Download, LayoutDashboard, Search, ShieldAlert, SlidersHorizontal, Sparkles, Zap } from "lucide-react";
import ChatBox from "../components/ChatBox";
import AnalyticsCharts from "../components/AnalyticsCharts";
import DecisionPanel from "../components/DecisionPanel";
import { useModelInfo } from "../hooks/useModelInfo";
import { usePredictions } from "../hooks/usePredictions";
import type { Prediction } from "../types/prediction";

const actionLabel = (action: string) => action.replaceAll("_", " ").toLowerCase();
const actionClass = (action: string) => `action-${actionLabel(action).replaceAll(" ", "-")}`;
const pretty = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function Dashboard() {
  const { predictions, loading } = usePredictions();
  const modelInfo = useModelInfo();
  const [selectedPrediction, setSelectedPrediction] = useState<Prediction | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedPrediction && predictions.length) setSelectedPrediction(predictions[0]);
  }, [predictions, selectedPrediction]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const filteredPredictions = useMemo(() => predictions.filter((prediction) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [prediction.message_id, prediction.message_text, prediction.action, prediction.message_type, prediction.reason]
      .some((value) => value?.toLowerCase().includes(query));
    const matchesFilter = filter === "all" || actionLabel(prediction.action) === filter;
    return matchesSearch && matchesFilter;
  }), [predictions, search, filter]);

  filteredPredictions.sort((a, b) => (Date.parse(b.created_at || "") || 0) - (Date.parse(a.created_at || "") || 0));

  const count = (action: string) => predictions.filter((prediction) => actionLabel(prediction.action) === action).length;
  const avgConfidence = predictions.length ? Math.round(predictions.reduce((sum, item) => sum + item.confidence, 0) / predictions.length * 100) : 0;
  const activeActions = ["notify", "digest", "mute"];
  const exportPredictions = () => {
    const columns = ["message_id", "action", "message_type", "reason", "confidence", "evidence_message_ids"] as const;
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [columns.join(","), ...predictions.map((prediction) => columns.map((column) => escape(prediction[column] ?? (column === "evidence_message_ids" ? "none" : ""))).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "output.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <a className="sidebar-brand" href="#overview"><span className="brand-icon"><Command size={17} /></span><span>Nexus<span className="brand-light">Notify</span></span></a>
        <div className="sidebar-section-label">Workspace</div>
        <nav className="side-nav" aria-label="Dashboard navigation">
          <a className="side-nav-link is-active" href="#overview"><LayoutDashboard size={17} /> Overview</a>
          <a className="side-nav-link" href="#notifications"><Bell size={17} /> Notifications <span className="nav-count">{predictions.length}</span></a>
          <a className="side-nav-link" href="#model"><Activity size={17} /> Model lab</a>
          <a className="side-nav-link" href="#analytics"><Database size={17} /> Analytics</a>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help"><CircleHelp size={17} /><span>Decisions are suggestions.<br />Review before automating.</span></div>
        <div className="sidebar-user"><div className="user-avatar">N</div><div><strong>Workspace</strong><span>Notification desk</span></div><span className="user-menu">•••</span></div>
      </aside>

      <main className="dashboard-main" id="overview">
        <header className="topbar">
          <div className="breadcrumb">Workspace <ChevronRight size={14} /> <strong>Overview</strong></div>
          <div className="topbar-right"><span className="live-status"><i />{modelInfo ? "Model online" : "Connecting"}</span><button className="icon-button" title="Notifications" aria-label="Notifications"><BellRing size={17} /></button><div className="topbar-avatar">N</div></div>
        </header>

        <div className="page-content">
          <section className="page-intro">
            <div><div className="intro-eyebrow"><Sparkles size={14} /> INTELLIGENCE DESK</div><h1>See what matters.</h1><p>One clear view of the messages competing for your attention.</p></div>
            <div className="intro-date"><span>MODEL STATUS</span><strong><i /> {modelInfo?.status === "trained" ? "Trained and ready" : "Starting up"}</strong></div>
          </section>

          <section className="overview-stats" aria-label="Notification overview">
            <article className="stat-card"><div className="stat-top"><span>Scored messages</span><span className="stat-icon icon-blue"><Bell size={17} /></span></div><div className="stat-number">{loading ? "—" : predictions.length}</div><div className="stat-foot">Across the current message set</div></article>
            <article className="stat-card"><div className="stat-top"><span>Notify now</span><span className="stat-icon icon-green"><Zap size={17} /></span></div><div className="stat-number">{loading ? "—" : count("notify")}</div><div className="stat-foot">Suggested for your attention</div></article>
            <article className="stat-card"><div className="stat-top"><span>In the digest</span><span className="stat-icon icon-amber"><Activity size={17} /></span></div><div className="stat-number">{loading ? "—" : count("digest")}</div><div className="stat-foot">Group together for later</div></article>
            <article className="stat-card"><div className="stat-top"><span>Mute suggestions</span><span className="stat-icon icon-red"><ShieldAlert size={17} /></span></div><div className="stat-number">{loading ? "—" : count("mute")}</div><div className="stat-foot">Lower priority or risky</div></article>
          </section>

          <section className="model-banner" id="model">
            <div className="model-banner-mark"><Sparkles size={19} /></div>
            <div className="model-banner-copy"><div className="model-banner-kicker">YOUR CLASSIFIER <span>● TRAINED</span></div><h2>{modelInfo?.algorithm ?? "TF-IDF + Logistic Regression"}</h2><p>Fitted on {modelInfo?.training_rows ?? "—"} labeled examples · classifies message type and recommended action</p></div>
            <div className="model-banner-meta"><div><span>TRAINING EXAMPLES</span><strong>{modelInfo?.training_rows ?? "—"}</strong></div><div><span>MEAN MODEL CONFIDENCE</span><strong>{loading ? "—" : `${avgConfidence}%`}</strong></div><a href="https://github.com/interviewstreet/hackerrank-orchestrate-august26/tree/main/dataset" target="_blank" rel="noreferrer">View source dataset <ChevronRight size={14} /></a></div>
          </section>

          <section className="inbox-toolbar" id="notifications">
            <div><div className="section-eyebrow">MESSAGE STREAM</div><h2>Notifications <span>{filteredPredictions.length}</span></h2></div>
            <div className="toolbar-actions"><label className="table-search"><Search size={16} /><input ref={searchRef} aria-label="Search notifications" placeholder="Search messages, types, actions…" value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>Ctrl K</kbd></label><button className="export-button" type="button" onClick={exportPredictions} disabled={loading || predictions.length === 0}><Download size={15} /> Export CSV</button></div>
          </section>

          <section className="workspace-grid inbox-grid">
            <div className="panel inbox-panel">
              <div className="inbox-controls"><div className="filter-tabs" role="group" aria-label="Filter by suggested action">
                {["all", ...activeActions].map((item) => <button className={filter === item ? "filter-tab active" : "filter-tab"} key={item} onClick={() => setFilter(item)}>{pretty(item)}{item !== "all" && <span>{count(item)}</span>}</button>)}
              </div><button className="sort-button" type="button"><SlidersHorizontal size={15} /> Newest first</button></div>
              {loading ? <div className="feed-empty">Loading notification stream…</div> : filteredPredictions.length === 0 ? <div className="feed-empty">No messages match this view.</div> : <div className="notification-feed">
                {filteredPredictions.map((prediction) => <NotificationRow key={prediction.message_id} prediction={prediction} selected={selectedPrediction?.message_id === prediction.message_id} onSelect={() => setSelectedPrediction(prediction)} />)}
              </div>}
              <div className="feed-footer"><span>Showing {filteredPredictions.length} of {predictions.length} scored messages</span><span>Sorted by message time</span></div>
            </div>
            <DecisionPanel prediction={selectedPrediction} />
          </section>

          <section id="analytics" className="analytics-section"><div className="section-heading"><div><div className="section-eyebrow">PATTERNS AT A GLANCE</div><h2>Message landscape</h2></div><span className="chart-note">Based on current model predictions</span></div><AnalyticsCharts predictions={predictions} /></section>
          <footer className="page-footer">NexusNotify <span>·</span> Built to make important messages easier to find.</footer>
        </div>
      </main>
      <ChatBox />
    </div>
  );
}

function NotificationRow({ prediction, selected, onSelect }: { prediction: Prediction; selected: boolean; onSelect: () => void }) {
  const snippet = (prediction.message_text || "No message preview available.").replace(/\s+/g, " ").trim();
  const label = actionLabel(prediction.action);
  return <button type="button" className={`notification-row${selected ? " selected" : ""}`} onClick={onSelect}>
    <span className={`feed-type-icon ${label === "mute" ? "feed-icon-red" : label === "digest" ? "feed-icon-amber" : "feed-icon-blue"}`}>{label === "mute" ? <ShieldAlert size={17} /> : label === "digest" ? <Activity size={17} /> : <Bell size={17} />}</span>
    <span className="feed-main"><span className="feed-title-line"><strong>{pretty(prediction.message_type)}</strong><span className={`action-pill ${actionClass(prediction.action)}`}>{label}</span></span><span className="feed-snippet">{snippet}</span><span className="feed-id">{prediction.message_id}<span>·</span>{pretty(prediction.conversation_type || "message")}</span></span>
    <span className="feed-confidence"><span>{Math.round(prediction.confidence * 100)}%</span><i><b style={{ width: `${Math.max(4, Math.min(100, prediction.confidence * 100))}%` }} /></i><small>confidence</small></span>
  </button>;
}
