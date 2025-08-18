#!/bin/bash

# ExploreDAO Website Deployment Script
# Founded January 8th, 2022

echo "🚀 Deploying ExploreDAO Website to Firebase..."

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI not found. Installing..."
    npm install -g firebase-tools
fi

# Check if logged in to Firebase
if ! firebase projects:list &> /dev/null; then
    echo "🔐 Please log in to Firebase..."
    firebase login
fi

# Set the project
echo "📁 Setting Firebase project to 'exploredao'..."
firebase use exploredao

# Build the website (if needed)
echo "🔨 Building website..."
# Add build commands here if you have a build process

# Deploy to Firebase Hosting
echo "🌐 Deploying to Firebase Hosting..."
firebase deploy --only hosting

# Deploy Firestore rules
echo "📊 Deploying Firestore rules..."
firebase deploy --only firestore:rules

# Deploy Storage rules
echo "💾 Deploying Storage rules..."
firebase deploy --only storage

echo "✅ Deployment complete!"
echo "🌍 Website: https://exploredao.web.app"
echo "📱 iOS App: Configure with Firebase project 'exploredao'"
