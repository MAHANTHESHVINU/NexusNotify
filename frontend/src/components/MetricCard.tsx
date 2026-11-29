type Props = { title: string; value: string };

export default function MetricCard({ title, value }: Props) {
  return <div className="metric-card"><div className="metric-label">{title}</div><p className="metric-value">{value}</p></div>;
}
