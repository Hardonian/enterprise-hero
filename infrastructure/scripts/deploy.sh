#!/bin/bash

# Enterprise Hero Deployment Script
set -e

echo "🚀 Starting Enterprise Hero deployment..."

# Configuration
ENVIRONMENT=${1:-staging}
VERSION=${2:-latest}

echo "📋 Deployment Configuration:"
echo "Environment: $ENVIRONMENT"
echo "Version: $VERSION"

# Validate environment
if [[ ! "$ENVIRONMENT" =~ ^(staging|production)$ ]]; then
    echo "❌ Invalid environment. Use 'staging' or 'production'"
    exit 1
fi

# Load environment variables
if [ -f ".env.$ENVIRONMENT" ]; then
    source ".env.$ENVIRONMENT"
else
    echo "❌ Environment file .env.$ENVIRONMENT not found"
    exit 1
fi

# Build and push Docker images
echo "🏗️ Building Docker images..."
docker build -t enterprise-hero/frontend:$VERSION ./frontend
docker build -t enterprise-hero/backend:$VERSION ./backend

echo "📤 Pushing images to registry..."
docker push enterprise-hero/frontend:$VERSION
docker push enterprise-hero/backend:$VERSION

# Deploy to Kubernetes
echo "🚀 Deploying to Kubernetes..."
kubectl apply -f infrastructure/kubernetes/$ENVIRONMENT/

# Wait for deployment to complete
echo "⏳ Waiting for deployment to complete..."
kubectl rollout status deployment/frontend-deployment -n enterprise-hero-$ENVIRONMENT
kubectl rollout status deployment/backend-deployment -n enterprise-hero-$ENVIRONMENT

# Run health checks
echo "🏥 Running health checks..."
kubectl get pods -n enterprise-hero-$ENVIRONMENT

echo "✅ Deployment completed successfully!"
