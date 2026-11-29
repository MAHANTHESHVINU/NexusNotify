import { useState } from "react";
import Header from "../components/Header";
import MetricCard from "../components/MetricCard";
import NotificationTable from "../components/NotificationTable";
import DecisionPanel from "../components/DecisionPanel";
import AnalyticsCharts from "../components/AnalyticsCharts";
import { useMetrics } from "../hooks/useMetrics";
import { usePredictions } from "../hooks/usePredictions";
import type { Prediction } from "../types/prediction";

export default function Dashboard() {
  const { metrics, loading } = useMetrics();
  const { predictions, loading: predictionLoading } = usePredictions();
  const [selectedPrediction, setSelectedPrediction] = useState<Prediction | null>(null);
  const [search, setSearch] = useState("");
  const filteredPredictions = predictions.filter((prediction) => {
    const query = search.toLowerCase();
    return prediction.message_id.toLowerCase().includes(query) || prediction.action.toLowerCase().includes(query) || prediction.message_type.toLowerCase().includes(query) || prediction.reason.toLowerCase().includes(query);
  });
  const metricValue = (value?: number) => loading ? "Loading" : value !== undefined ? `${(value * 100).toFixed(2)}%` : "—";

  return (
    <main className="dashboard-shell">
      <div className="dashboard-content">
        <Header />
        <section className="metrics-grid" aria-label="Model performance">
          <MetricCard title="Accuracy" value={metricValue(metrics?.accuracy)} />
          <MetricCard title="Precision" value={metricValue(metrics?.precision)} />
          <MetricCard title="Recall" value={metricValue(metrics?.recall)} />
          <MetricCard title="F1 score" value={metricValue(metrics?.f1_score)} />
        </section>
        <div className="search-wrap">
          <span className="search-icon" aria-hidden="true">⌕</span>
          <input className="search-input" type="text" placeholder="Search by message ID, action, type, or reason" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <section className="workspace-grid">
          <NotificationTable predictions={filteredPredictions} loading={predictionLoading} onSelect={setSelectedPrediction} />
          <DecisionPanel prediction={selectedPrediction} />
        </section>
        <AnalyticsCharts predictions={filteredPredictions} />
      </div>
    </main>
  );
}
