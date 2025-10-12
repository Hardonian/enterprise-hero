import { createApp } from './app';

const PORT = process.env.PORT || 4000;

createApp().then(app => {
  app.listen(PORT, () => {
    console.log(`✅ Enterprise Hero Backend running on port ${PORT}`);
    console.log(`📊 GraphQL: http://localhost:${PORT}/graphql`);
    console.log(`🏥 Health: http://localhost:${PORT}/health`);
  });
}).catch(err => {
  console.error('❌ Failed to start:', err);
  process.exit(1);
});
