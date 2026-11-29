import type { Prediction } from "../types/prediction";

type Props = { predictions: Prediction[]; loading: boolean; onSelect: (prediction: Prediction) => void };

const typeClass = (type: string) => type === "PHISHING" ? "tag-phishing" : type === "PROMOTION" ? "tag-promotion" : type === "TRANSACTIONAL" ? "tag-transactional" : "tag-default";

export default function NotificationTable({ predictions, loading, onSelect }: Props) {
  return <div className="panel">
    <div className="panel-heading"><h2 className="panel-title">Notifications</h2><span className="table-kicker">{loading ? "Updating" : `${predictions.length} records`}</span></div>
    {loading ? <p className="decision-empty">Loading notifications…</p> : <div className="table-wrap"><table className="notification-table"><thead><tr><th>Message ID</th><th>Action</th><th>Type</th><th>Confidence</th></tr></thead><tbody>
      {predictions.map((prediction) => <tr key={prediction.message_id} onClick={() => onSelect(prediction)}><td className="message-id">{prediction.message_id}</td><td><span className={`tag ${prediction.action === "SUPPRESS" ? "tag-action-suppress" : "tag-action-deliver"}`}>{prediction.action}</span></td><td><span className={`tag ${typeClass(prediction.message_type)}`}>{prediction.message_type}</span></td><td className="confidence">{(prediction.confidence * 100).toFixed(1)}%</td></tr>)}
    </tbody></table></div>}
  </div>;
}
