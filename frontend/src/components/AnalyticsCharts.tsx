import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis } from "recharts";
import type { Prediction } from "../types/prediction";

type Props = { predictions: Prediction[] };
const COLORS = ["#536f86", "#718d73", "#9a4c42", "#b28a6e", "#7b7188"];

export default function AnalyticsCharts({ predictions }: Props) {
  const typeCounts = predictions.reduce((acc, prediction) => { acc[prediction.message_type] = (acc[prediction.message_type] || 0) + 1; return acc; }, {} as Record<string, number>);
  const pieData = Object.entries(typeCounts).map(([name, value]) => ({ name, value }));
  const confidenceData = predictions.map((prediction) => ({ id: prediction.message_id, confidence: Number((prediction.confidence * 100).toFixed(1)) }));
  return <section className="charts-grid">
    <div className="panel chart-card"><div className="panel-heading"><h3>Notification types</h3><span className="table-kicker">Distribution</span></div>{pieData.length ? <ResponsiveContainer width="100%" height={300}><PieChart><Pie data={pieData} dataKey="value" nameKey="name" outerRadius={100} label>{pieData.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer> : <div className="chart-empty">No notification data.</div>}</div>
    <div className="panel chart-card"><div className="panel-heading"><h3>Confidence scores</h3><span className="table-kicker">By record</span></div>{confidenceData.length ? <ResponsiveContainer width="100%" height={300}><BarChart data={confidenceData}><CartesianGrid stroke="#e5e1d8" strokeDasharray="2 4" /><XAxis dataKey="id" hide /><YAxis stroke="#9a978f" /><Tooltip /><Bar dataKey="confidence" fill="#8c3f32" /></BarChart></ResponsiveContainer> : <div className="chart-empty">No confidence data.</div>}</div>
  </section>;
}
