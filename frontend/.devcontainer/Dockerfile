FROM mcr.microsoft.com/devcontainers/typescript-node:20

# Install pnpm globally
RUN npm install -g pnpm

# Create workspace directory with proper permissions
WORKDIR /workspace

# The node user (UID 1000) should own the workspace
RUN mkdir -p /workspace && \
    chown -R node:node /workspace

# Switch to node user
USER node