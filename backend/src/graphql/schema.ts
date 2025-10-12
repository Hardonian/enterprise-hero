import { gql } from 'apollo-server-express';

export const typeDefs = gql\`
  type User {
    id: ID!
    email: String!
    firstName: String!
    lastName: String!
    role: UserRole!
    avatar: String
    isActive: Boolean!
    enterprise: Enterprise!
  }

  type Enterprise {
    id: ID!
    name: String!
    slug: String!
    logo: String
    status: String!
    users: [User!]!
    stores: [Store!]!
    campaigns: [Campaign!]!
  }

  type Store {
    id: ID!
    shopDomain: String!
    region: String
    isPrimary: Boolean!
    isActive: Boolean!
    analytics: JSON
  }

  type Campaign {
    id: ID!
    campaignName: String!
    platforms: [String!]!
    status: CampaignStatus!
    budget: Float
    performanceData: JSON
    aiPredictions: JSON
  }

  type Notification {
    id: ID!
    title: String!
    message: String!
    type: String!
    isRead: Boolean!
    createdAt: String!
  }

  type AuditLog {
    id: ID!
    action: String!
    resourceType: String
    metadata: JSON
    createdAt: String!
  }

  enum UserRole {
    SUPER_ADMIN
    ADMIN
    MANAGER
    USER
  }

  enum CampaignStatus {
    DRAFT
    ACTIVE
    PAUSED
    COMPLETED
  }

  scalar JSON

  type Query {
    me: User!
    enterprise(id: ID!): Enterprise
    campaigns(enterpriseId: ID!, status: CampaignStatus): [Campaign!]!
    stores(enterpriseId: ID!): [Store!]!
    notifications(userId: ID!, unreadOnly: Boolean): [Notification!]!
    auditLogs(enterpriseId: ID!, limit: Int): [AuditLog!]!
  }

  type Mutation {
    updateUser(id: ID!, input: UserInput!): User!
    createCampaign(input: CampaignInput!): Campaign!
    updateCampaignStatus(id: ID!, status: CampaignStatus!): Campaign!
    markNotificationRead(id: ID!): Notification!
    predictCampaignPerformance(campaignId: ID!): JSON!
  }

  type Subscription {
    campaignUpdated(enterpriseId: ID!): Campaign!
    notificationReceived(userId: ID!): Notification!
  }

  input UserInput {
    firstName: String
    lastName: String
    role: UserRole
  }

  input CampaignInput {
    enterpriseId: ID!
    campaignName: String!
    platforms: [String!]!
    budget: Float
    automationRules: JSON!
  }
\`;
