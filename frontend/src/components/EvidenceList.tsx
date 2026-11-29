type Props = { evidence?: string | string[] };

export default function EvidenceList({ evidence }: Props) {
  const items = Array.isArray(evidence) ? evidence : (evidence || "").split(",").map((id) => id.trim()).filter(Boolean);
  return <div className="evidence-block"><div className="evidence-heading">RELATED EXAMPLES</div>{items.length ? items.map((id) => <div className="evidence-item" key={id}>{id}</div>) : <p className="evidence-empty">No labeled reference example was attached to this prediction.</p>}</div>;
}
