import { createApp } from './app';
(async () => {
  const port = Number(process.env.PORT || 4000);
  try {
    const app = await createApp();
    app.listen(port, () => {
      console.log(`🚀 Enterprise Integrations API on :${port}`);
      console.log(`🔗 Health: http://localhost:${port}/health  |  🔧 Integrations: /integrations/*`);
    });
  } catch (e) {
    console.error('❌ Failed to start:', e); process.exit(1);
  }
})();
