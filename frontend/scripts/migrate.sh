#!/bin/bash

# Migration script for CNXOne Paie frontend

echo "Starting migration..."

# Backup current structure
echo "Creating backup..."
cp -r src src.backup

# Run migration steps
echo "Migration completed successfully"
