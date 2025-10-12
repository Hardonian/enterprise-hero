import { ApolloServer } from 'apollo-server-express';
import { typeDefs } from './schema';
import { resolvers } from './resolvers';
import { GraphQLJSON } from 'graphql-type-json';

const customResolvers = {
  ...resolvers,
  JSON: GraphQLJSON,
};

export const apolloServer = new ApolloServer({
  typeDefs,
  resolvers: customResolvers,
  context: ({ req }) => ({
    userId: req.headers['x-user-id'] || 'system',
    enterpriseId: req.headers['x-enterprise-id'] || 'system',
    ip: req.ip,
  }),
  introspection: true,
  playground: process.env.NODE_ENV !== 'production',
});
