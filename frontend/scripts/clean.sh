#!/bin/bash

# Clean build artifacts and cache

echo "Cleaning..."

rm -rf .next
rm -rf node_modules/.cache
rm -rf dist

echo "Clean completed"
