import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API_BASE = 'http://localhost:4000/dashboard';

export default function App() {
  const [enterpriseId] = useState('demo_ent_123');
  const [metrics, setMetrics] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  async function fetchData() {
    try {
      const [metricsRes, alertsRes, goalsRes] = await Promise.all([
        fetch(`${API_BASE}/metrics/${enterpriseId}`),
        fetch(`${API_BASE}/alerts/${enterpriseId}`),
        fetch(`${API_BASE}/goals/${enterpriseId}`)
      ]);
      setMetrics(await metricsRes.json());
      setAlerts(await alertsRes.json());
      setGoals(await goalsRes.json());
      setLoading(false);
    } catch (err) {
      console.error('Fetch error:', err);
    }
  }

  if (loading) return <div className="loading">⏳ Loading...</div>;

  return (
    <div className="dashboard">
      <header>
        <h1>🎯 Enterprise Hero Command Center</h1>
        <div className="live">● LIVE</div>
      </header>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="label">Total Revenue</div><div className="value">${metrics?.total.revenue.toLocaleString()}</div></div>
        <div className="kpi-card"><div className="label">Orders</div><div className="value">{metrics?.total.orders.toLocaleString()}</div></div>
        <div className="kpi-card"><div className="label">ROAS</div><div className="value">{metrics?.total.roas.toFixed(2)}x</div></div>
        <div className="kpi-card"><div className="label">Conv Rate</div><div className="value">{metrics?.total.conversionRate.toFixed(2)}%</div></div>
      </div>
      {alerts.length > 0 && (
        <div className="section">
          <h2>🚨 Alerts</h2>
          {alerts.map(a => (
            <div key={a.id} className={`alert alert-${a.severity.toLowerCase()}`}>
              <strong>{a.title}</strong><p>{a.message}</p>
            </div>
          ))}
        </div>
      )}
      <div className="section">
        <h2>🎯 Goals</h2>
        {goals.map(g => (
          <div key={g.id} className="goal">
            <div className="goal-header">
              <span>{g.goal_type}</span>
              <span className={g.progress?.onTrack ? 'on-track' : 'at-risk'}>
                {g.progress?.onTrack ? '✅ On Track' : '⚠️ At Risk'}
              </span>
            </div>
            <div className="progress-bar">
              <div className="fill" style={{ width: `${Math.min(g.progress?.percentComplete || 0, 100)}%` }} />
            </div>
            <div className="goal-details">
              <span>{g.current_value.toFixed(2)} / {g.target_value}</span>
              <span>{g.progress?.percentComplete.toFixed(1)}%</span>
            </div>
          </div>
        ))}
      </div>
      <div className="section">
        <h2>📊 Store Performance</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={metrics?.byStore || []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="shopDomain" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="revenue" fill="#4F46E5" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <style>{`*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui;background:#0F172A;color:#E2E8F0}.dashboard{max-width:1400px;margin:0 auto;padding:2rem}header{display:flex;justify-content:space-between;align-items:center;margin-bottom:2rem}.live{background:#10B981;color:white;padding:0.5rem 1rem;border-radius:9999px;font-weight:600}.kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:1rem;margin-bottom:2rem}.kpi-card{background:#1E293B;padding:1.5rem;border-radius:0.5rem}.label{color:#94A3B8;font-size:0.875rem;margin-bottom:0.5rem}.value{font-size:2rem;font-weight:700}.section{background:#1E293B;padding:1.5rem;border-radius:0.5rem;margin-bottom:2rem}.alert{background:#0F172A;padding:1rem;border-radius:0.5rem;margin:0.5rem 0;border-left:4px solid}.alert-warning{border-color:#F59E0B}.alert-critical{border-color:#EF4444}.goal{background:#0F172A;padding:1rem;border-radius:0.5rem;margin-top:1rem}.goal-header{display:flex;justify-content:space-between;margin-bottom:0.5rem}.on-track{color:#10B981}.at-risk{color:#F59E0B}.progress-bar{height:8px;background:#334155;border-radius:9999px;overflow:hidden}.fill{height:100%;background:linear-gradient(90deg,#4F46E5,#06B6D4)}.goal-details{display:flex;justify-content:space-between;margin-top:0.5rem;font-size:0.875rem;color:#94A3B8}h2{margin-bottom:1rem}.loading{display:flex;justify-content:center;align-items:center;height:100vh;font-size:1.5rem}`}</style>
    </div>
  );
}
