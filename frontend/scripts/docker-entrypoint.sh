#!/bin/bash
# scripts/docker-entrypoint.sh

set -e

echo "🚀 Starting cnxone-frontend Application"

# Using mock data mode - no database initialization needed
echo "📊 Using mock data mode - skipping database initialization"

# Start the application
echo "🌟 Starting Next.js application..."
exec "$@"