import { getPrisma } from '../config/database';
import https from 'https';

export async function sendAlert(alert: any): Promise<void> {
  const prisma = getPrisma();
  const id = `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  try {
    await prisma.$executeRaw`INSERT INTO alerts (id, enterprise_id, store_id, severity, alert_type, title, message, metadata) VALUES (${id}, ${alert.enterpriseId}, ${alert.storeId || null}, ${alert.severity}, 'AUTOMATED', ${alert.title}, ${alert.message}, ${JSON.stringify(alert.metadata || {})}::jsonb) ON CONFLICT DO NOTHING`;
    const webhook = process.env.SLACK_WEBHOOK_URL;
    if (webhook && webhook !== 'not_configured') {
      await sendSlack(webhook, alert).catch(err => console.error('[ALERTS] Slack failed:', err.message));
    }
    console.log(`[ALERT] ${alert.severity}: ${alert.title}`);
  } catch (error) {
    console.error('[ALERTS] Error:', error);
  }
}

function sendSlack(webhook: string, alert: any): Promise<void> {
  const color = alert.severity === 'CRITICAL' ? 'danger' : alert.severity === 'WARNING' ? 'warning' : 'good';
  const payload = JSON.stringify({ attachments: [{ color, title: alert.title, text: alert.message, footer: 'Enterprise Hero AI', ts: Math.floor(Date.now() / 1000) }] });
  return new Promise((resolve, reject) => {
    const url = new URL(webhook);
    const req = https.request({ hostname: url.hostname, path: url.pathname, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } }, (res) => res.statusCode === 200 ? resolve() : reject(new Error(`HTTP ${res.statusCode}`)));
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}
