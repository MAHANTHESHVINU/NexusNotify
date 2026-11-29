type Props = { evidence?: string };

export default function EvidenceList({ evidence }: Props) {
  if (!evidence) return <div><div className="evidence-heading">Evidence</div><p className="decision-empty">No evidence available.</p></div>;
  return <div><div className="evidence-heading">Evidence</div>{evidence.split(",").map((id) => <div className="evidence-item" key={id}>{id.trim()}</div>)}</div>;
}
