import express from 'express';
import { ApolloServer } from 'apollo-server-express';
import { buildSchema } from 'type-graphql';
import cors from 'cors';
import helmet from 'helmet';
import { PrismaClient } from '@prisma/client';

import { EnterpriseResolver } from './schema/resolvers/EnterpriseResolver';
import { authMiddleware } from './middleware/auth';

const prisma = new PrismaClient();

export async function createApp() {
  const app = express();
  
  // Security middleware
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  
  // Build GraphQL schema
  const schema = await buildSchema({
    resolvers: [EnterpriseResolver],
    authChecker: authMiddleware,
  });
  
  // Create Apollo Server
  const server = new ApolloServer({
    schema,
    context: ({ req }) => ({
      req,
      prisma,
    }),
    introspection: process.env.NODE_ENV !== 'production',
    playground: process.env.NODE_ENV !== 'production',
  });
  
  await server.start();
  server.applyMiddleware({ app, path: '/graphql' });
  
  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });
  
  return app;
}
