import { ArrowUpRight, Sparkles } from "lucide-react";
import type { Prediction } from "../types/prediction";
import EvidenceList from "./EvidenceList";

type Props = { prediction: Prediction | null };

export default function DecisionPanel({ prediction }: Props) {
  return <aside className="panel decision-panel">
    <div className="decision-panel-heading"><div><div className="section-eyebrow">MODEL REVIEW</div><h2>Decision detail</h2></div><span className="review-mark"><Sparkles size={16} /></span></div>
    {!prediction ? <div className="decision-placeholder"><span><ArrowUpRight size={18} /></span><strong>Select a message</strong><p>See its preview, suggested action, and model confidence here.</p></div> : <div className="decision-detail">
      <div className="decision-message"><span className="decision-message-label">MESSAGE PREVIEW</span><p>{prediction.message_text || "No message text available."}</p><span className="decision-message-id">{prediction.message_id}</span></div>
      <div className="decision-recommendation"><span className="decision-message-label">SUGGESTED ACTION</span><strong>{prediction.action.replaceAll("_", " ")}</strong><span className="recommend-type">{prediction.message_type.replaceAll("_", " ")}</span></div>
      <div className="confidence-detail"><div><span>MODEL CONFIDENCE</span><strong>{(prediction.confidence * 100).toFixed(1)}%</strong></div><div className="confidence-track"><i style={{ width: `${Math.max(4, Math.min(100, prediction.confidence * 100))}%` }} /></div><p>Classifier score; it is not a measured accuracy.</p></div>
      <div className="decision-reason"><span className="decision-message-label">WHY THIS LABEL</span><p>{prediction.reason}</p></div>
      <EvidenceList evidence={prediction.evidence_message_ids} />
    </div>}
  </aside>;
}
