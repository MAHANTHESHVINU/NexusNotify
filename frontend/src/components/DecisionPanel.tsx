import type { Prediction } from "../types/prediction";
import EvidenceList from "./EvidenceList";

type Props = { prediction: Prediction | null };

export default function DecisionPanel({ prediction }: Props) {
  return <aside className="panel"><div className="panel-heading"><h2 className="panel-title">AI decision</h2><span className="table-kicker">Review</span></div>
    {!prediction ? <p className="decision-empty">Select a notification to inspect its decision, confidence, and evidence trail.</p> : <div className="detail-list">
      <div className="detail-item"><div className="detail-label">Message ID</div><p className="detail-value">{prediction.message_id}</p></div>
      <div className="detail-item"><div className="detail-label">Action</div><p className="detail-value decision-action">{prediction.action}</p></div>
      <div className="detail-item"><div className="detail-label">Message type</div><p className="detail-value">{prediction.message_type}</p></div>
      <div className="detail-item"><div className="detail-label">Confidence</div><p className="detail-value">{(prediction.confidence * 100).toFixed(2)}%</p></div>
      <div className="detail-item"><div className="detail-label">Reason</div><p className="detail-value">{prediction.reason}</p></div>
      <EvidenceList evidence={prediction.evidence_message_ids} />
    </div>}
  </aside>;
}
