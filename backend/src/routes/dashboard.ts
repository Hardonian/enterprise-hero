import { Router } from 'express';
import { getPrisma } from '../config/database';
import { MultiStoreService } from '../services/multi-store.service';
import { GoalEngine } from '../ai/goal-engine';
import { AnomalyDetector } from '../ai/anomaly-detector';
import { Optimizer } from '../ai/optimizer';

const router = Router();

router.get('/metrics/:enterpriseId', async (req, res) => {
  try {
    const metrics = await new MultiStoreService().getAggregatedMetrics(req.params.enterpriseId);
    res.json(metrics);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/goals/:enterpriseId', async (req, res) => {
  try {
    const goals = await getPrisma().$queryRaw<any[]>`SELECT * FROM goals WHERE enterprise_id = ${req.params.enterpriseId} AND status = 'ACTIVE'`;
    const progress = await Promise.all(goals.map(g => new GoalEngine().calculateGoalProgress(g.id)));
    res.json(goals.map((g, i) => ({ ...g, progress: progress[i] })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/alerts/:enterpriseId', async (req, res) => {
  try {
    const alerts = await getPrisma().$queryRaw<any[]>`SELECT * FROM alerts WHERE enterprise_id = ${req.params.enterpriseId} AND is_resolved = FALSE ORDER BY created_at DESC LIMIT 50`;
    res.json(alerts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/anomalies/:enterpriseId', async (req, res) => {
  try {
    const anomalies = await new AnomalyDetector().detectAnomalies(req.params.enterpriseId);
    res.json(anomalies);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/optimizations/:enterpriseId', async (req, res) => {
  try {
    const actions = await new Optimizer().generateOptimizations(req.params.enterpriseId);
    res.json(actions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/execute-action/:actionId', async (req, res) => {
  try {
    await new Optimizer().executeAction(req.params.actionId);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
