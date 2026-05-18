#!/bin/bash

# Detect OS
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux - use host network
    echo "🐧 Linux detected - using host network mode"
    docker run \
      --network host \
      -v $(pwd):/app \
      -v /app/node_modules \
      -v /app/.next \
      -e USE_MOCK_DATA=true \
      -e NODE_OPTIONS="--max-old-space-size=4096" \
      cnxone-paie-frontend:dev
elif [[ "$OSTYPE" == "darwin"* ]]; then
    # MacOS - use bridge with polling
    echo "🍎 macOS detected - using bridge network with polling"
    docker run \
      -p 3000:3000 \
      -v $(pwd):/app \
      -v /app/node_modules \
      -v /app/.next \
      -e USE_MOCK_DATA=true \
      -e CHOKIDAR_USEPOLLING=true \
      -e WATCHPACK_POLLING=true \
      -e NODE_OPTIONS="--max-old-space-size=4096" \
      cnxone-paie-frontend:dev
fi
