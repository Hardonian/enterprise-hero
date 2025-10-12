import 'reflect-metadata';
import { createApp } from './app';
import { config } from './config/database';

async function bootstrap() {
  try {
    const app = await createApp();
    const port = process.env.PORT || 4000;
    
    app.listen(port, () => {
      console.log(`🚀 Enterprise Hero Backend running on port ${port}`);
      console.log(`📊 GraphQL Playground: http://localhost:${port}/graphql`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();
