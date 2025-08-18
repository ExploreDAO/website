#!/usr/bin/env python3
"""
ExploreDAO Website Backend
A Flask-based backend service for the ExploreDAO website.

This backend handles:
- User authentication via Firebase
- Location discovery and management
- NFT generation and metadata
- User profile management
- Community features

Founded January 8th, 2022
"""

import os
import json
import logging
import uuid
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from pathlib import Path

from flask import Flask, request, jsonify, render_template, session, redirect, url_for
from flask_cors import CORS
from dotenv import load_dotenv
import firebase_admin
from firebase_admin import credentials, firestore, auth, storage
import requests
from PIL import Image
import qrcode
import io
import base64

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
app.secret_key = os.getenv('FLASK_SECRET_KEY', 'dev-secret-key-change-in-production')

# Configure CORS
cors_origins = os.getenv('CORS_ORIGINS', 'http://localhost:3000,http://localhost:5000').split(',')
CORS(app, origins=cors_origins, supports_credentials=True)

# Firebase configuration
FIREBASE_CONFIG = {
    'apiKey': os.getenv('FIREBASE_API_KEY'),
    'authDomain': os.getenv('FIREBASE_AUTH_DOMAIN', 'exploredao.firebaseapp.com'),
    'projectId': os.getenv('FIREBASE_PROJECT_ID', 'exploredao'),
    'storageBucket': os.getenv('FIREBASE_STORAGE_BUCKET', 'exploredao.appspot.com'),
    'messagingSenderId': os.getenv('FIREBASE_MESSAGING_SENDER_ID'),
    'appId': os.getenv('FIREBASE_APP_ID'),
    'measurementId': os.getenv('FIREBASE_MEASUREMENT_ID')
}

# Initialize Firebase Admin SDK
try:
    # Try to use service account key if available
    service_account_path = os.getenv('GOOGLE_APPLICATION_CREDENTIALS')
    if service_account_path and os.path.exists(service_account_path):
        cred = credentials.Certificate(service_account_path)
    else:
        # Use default credentials (for local development)
        cred = credentials.ApplicationDefault()
    
    firebase_admin.initialize_app(cred, {
        'storageBucket': FIREBASE_CONFIG['storageBucket']
    })
    
    # Initialize Firebase services
    db = firestore.client()
    bucket = storage.bucket()
    
    logger.info("Firebase Admin SDK initialized successfully")
except Exception as e:
    logger.error(f"Failed to initialize Firebase Admin SDK: {e}")
    db = None
    bucket = None

# Data models
class Location:
    def __init__(self, data):
        self.id = data.get('id', str(uuid.uuid4()))
        self.name = data.get('name', '')
        self.description = data.get('description', '')
        self.latitude = data.get('latitude', 0.0)
        self.longitude = data.get('longitude', 0.0)
        self.address = data.get('address', '')
        self.category = data.get('category', 'Unknown')
        self.rarity = data.get('rarity', 'Common')
        self.discovered_at = data.get('discovered_at', datetime.utcnow())
        self.image_url = data.get('image_url')
        self.created_by = data.get('created_by')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'address': self.address,
            'category': self.category,
            'rarity': self.rarity,
            'discovered_at': self.discovered_at.isoformat(),
            'image_url': self.image_url,
            'created_by': self.created_by
        }

class NFT:
    def __init__(self, data):
        self.id = data.get('id', str(uuid.uuid4()))
        self.token_id = data.get('token_id', '')
        self.name = data.get('name', '')
        self.description = data.get('description', '')
        self.image_url = data.get('image_url', '')
        self.metadata_url = data.get('metadata_url', '')
        self.location_id = data.get('location_id', '')
        self.rarity = data.get('rarity', 'Common')
        self.minted_at = data.get('minted_at', datetime.utcnow())
        self.blockchain = data.get('blockchain', 'Ethereum')
        self.contract_address = data.get('contract_address', '')
        self.owner = data.get('owner', '')
        self.attributes = data.get('attributes', [])
    
    def to_dict(self):
        return {
            'id': self.id,
            'token_id': self.token_id,
            'name': self.name,
            'description': self.description,
            'image_url': self.image_url,
            'metadata_url': self.metadata_url,
            'location_id': self.location_id,
            'rarity': self.rarity,
            'minted_at': self.minted_at.isoformat(),
            'blockchain': self.blockchain,
            'contract_address': self.contract_address,
            'owner': self.owner,
            'attributes': self.attributes
        }

class User:
    def __init__(self, data):
        self.id = data.get('id', str(uuid.uuid4()))
        self.wallet_address = data.get('wallet_address', '')
        self.username = data.get('username')
        self.email = data.get('email')
        self.profile_image = data.get('profile_image')
        self.join_date = data.get('join_date', datetime.utcnow())
        self.total_discoveries = data.get('total_discoveries', 0)
        self.total_nfts = data.get('total_nfts', 0)
        self.level = data.get('level', 1)
        self.experience = data.get('experience', 0)
    
    def to_dict(self):
        return {
            'id': self.id,
            'wallet_address': self.wallet_address,
            'username': self.username,
            'email': self.email,
            'profile_image': self.profile_image,
            'join_date': self.join_date.isoformat(),
            'total_discoveries': self.total_discoveries,
            'total_nfts': self.total_nfts,
            'level': self.level,
            'experience': self.experience
        }

# Routes
@app.route('/')
def index():
    """Main landing page"""
    return render_template('index.html')

@app.route('/explore')
def explore():
    """Explore locations page"""
    return render_template('explore.html')

@app.route('/collection')
def collection():
    """NFT collection page"""
    return render_template('collection.html')

@app.route('/connect-wallet')
def connect_wallet():
    """Wallet connection page"""
    return render_template('connect_wallet.html')

@app.route('/api/health')
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'firebase_connected': db is not None
    })

@app.route('/api/locations/discover', methods=['POST'])
def discover_locations():
    """Discover locations within a specified radius"""
    try:
        data = request.get_json()
        latitude = data.get('latitude', 0.0)
        longitude = data.get('longitude', 0.0)
        radius = data.get('radius', 1000.0)
        
        if not db:
            # Fallback to mock data if Firebase is not available
            return jsonify(mock_discover_locations(latitude, longitude, radius))
        
        # Query Firestore for nearby locations
        locations_ref = db.collection('locations')
        query = locations_ref.where('latitude', '>=', latitude - (radius / 111000))
        query = query.where('latitude', '<=', latitude + (radius / 111000))
        
        docs = query.stream()
        discovered_locations = []
        
        for doc in docs:
            location_data = doc.to_dict()
            location_data['id'] = doc.id
            
            # Calculate actual distance
            distance = calculate_distance(
                latitude, longitude,
                location_data['latitude'], location_data['longitude']
            )
            
            if distance <= radius:
                discovered_locations.append(Location(location_data).to_dict())
        
        # Sort by distance
        discovered_locations.sort(key=lambda x: x.get('distance', 0))
        
        logger.info(f"Discovered {len(discovered_locations)} locations")
        return jsonify(discovered_locations)
        
    except Exception as e:
        logger.error(f"Error discovering locations: {e}")
        return jsonify({'error': 'Failed to discover locations'}), 500

@app.route('/api/locations', methods=['GET'])
def get_locations():
    """Get paginated list of locations"""
    try:
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 20))
        
        if not db:
            # Fallback to mock data
            return jsonify(mock_get_locations(page, limit))
        
        # Query Firestore
        locations_ref = db.collection('locations')
        query = locations_ref.order_by('discovered_at', direction=firestore.Query.DESCENDING)
        
        # Apply pagination
        start_index = (page - 1) * limit
        docs = query.offset(start_index).limit(limit).stream()
        
        locations = []
        for doc in docs:
            location_data = doc.to_dict()
            location_data['id'] = doc.id
            locations.append(Location(location_data).to_dict())
        
        return jsonify(locations)
        
    except Exception as e:
        logger.error(f"Error getting locations: {e}")
        return jsonify({'error': 'Failed to get locations'}), 500

@app.route('/api/nfts', methods=['GET'])
def get_nfts():
    """Get paginated list of NFTs"""
    try:
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 20))
        owner = request.args.get('owner')
        
        if not db:
            # Fallback to mock data
            return jsonify(mock_get_nfts(page, limit, owner))
        
        # Query Firestore
        nfts_ref = db.collection('nfts')
        if owner:
            query = nfts_ref.where('owner', '==', owner)
        else:
            query = nfts_ref
        
        query = query.order_by('minted_at', direction=firestore.Query.DESCENDING)
        
        # Apply pagination
        start_index = (page - 1) * limit
        docs = query.offset(start_index).limit(limit).stream()
        
        nfts = []
        for doc in docs:
            nft_data = doc.to_dict()
            nft_data['id'] = doc.id
            nfts.append(NFT(nft_data).to_dict())
        
        return jsonify(nfts)
        
    except Exception as e:
        logger.error(f"Error getting NFTs: {e}")
        return jsonify({'error': 'Failed to get NFTs'}), 500

@app.route('/api/users/profile', methods=['GET'])
def get_user_profile():
    """Get user profile by wallet address"""
    try:
        wallet_address = request.args.get('wallet_address')
        if not wallet_address:
            return jsonify({'error': 'Wallet address required'}), 400
        
        if not db:
            # Fallback to mock data
            return jsonify(mock_get_user_profile(wallet_address))
        
        # Query Firestore
        users_ref = db.collection('users')
        query = users_ref.where('wallet_address', '==', wallet_address)
        docs = query.stream()
        
        for doc in docs:
            user_data = doc.to_dict()
            user_data['id'] = doc.id
            return jsonify(User(user_data).to_dict())
        
        return jsonify({'error': 'User not found'}), 404
        
    except Exception as e:
        logger.error(f"Error getting user profile: {e}")
        return jsonify({'error': 'Failed to get user profile'}), 500

@app.route('/api/stats/overview')
def get_stats_overview():
    """Get overall statistics"""
    try:
        if not db:
            # Fallback to mock data
            return jsonify(mock_get_stats_overview())
        
        # Query Firestore for statistics
        locations_count = len(list(db.collection('locations').stream()))
        nfts_count = len(list(db.collection('nfts').stream()))
        users_count = len(list(db.collection('users').stream()))
        
        # Calculate rarity distribution
        rarity_counts = {}
        locations_ref = db.collection('locations')
        docs = locations_ref.stream()
        
        for doc in docs:
            location_data = doc.to_dict()
            rarity = location_data.get('rarity', 'Common')
            rarity_counts[rarity] = rarity_counts.get(rarity, 0) + 1
        
        return jsonify({
            'total_locations': locations_count,
            'total_nfts': nfts_count,
            'total_users': users_count,
            'rarity_distribution': rarity_counts,
            'last_updated': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error getting stats: {e}")
        return jsonify({'error': 'Failed to get statistics'}), 500

# Utility functions
def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two coordinates in meters"""
    from math import radians, cos, sin, asin, sqrt
    
    # Convert to radians
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    
    # Haversine formula
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * asin(sqrt(a))
    
    # Earth's radius in meters
    r = 6371000
    return c * r

# Mock data functions (fallback when Firebase is not available)
def mock_discover_locations(latitude, longitude, radius):
    """Mock location discovery"""
    mock_locations = [
        {
            'id': str(uuid.uuid4()),
            'name': 'Central Park Discovery',
            'description': 'A beautiful urban park in the heart of New York City',
            'latitude': 40.7829,
            'longitude': -73.9654,
            'address': 'Central Park, New York, NY',
            'category': 'Park',
            'rarity': 'Rare',
            'discovered_at': datetime.utcnow().isoformat(),
            'image_url': 'https://via.placeholder.com/400x400/45B7D1/FFFFFF?text=Central+Park'
        },
        {
            'id': str(uuid.uuid4()),
            'name': 'Times Square Landmark',
            'description': 'The iconic crossroads of the world',
            'latitude': 40.7580,
            'longitude': -73.9855,
            'address': 'Times Square, New York, NY',
            'category': 'Landmark',
            'rarity': 'Common',
            'discovered_at': datetime.utcnow().isoformat(),
            'image_url': 'https://via.placeholder.com/400x400/FF6B6B/FFFFFF?text=Times+Square'
        }
    ]
    
    # Filter by distance
    discovered = []
    for location in mock_locations:
        distance = calculate_distance(
            latitude, longitude,
            location['latitude'], location['longitude']
        )
        if distance <= radius:
            location['distance'] = distance
            discovered.append(location)
    
    return discovered

def mock_get_locations(page, limit):
    """Mock locations list"""
    return mock_discover_locations(40.7128, -74.0060, 10000)

def mock_get_nfts(page, limit, owner=None):
    """Mock NFTs list"""
    return []

def mock_get_user_profile(wallet_address):
    """Mock user profile"""
    return {
        'id': str(uuid.uuid4()),
        'wallet_address': wallet_address,
        'username': 'Explorer',
        'email': 'explorer@exploredao.xyz',
        'total_discoveries': 4,
        'total_nfts': 1,
        'level': 5,
        'experience': 1250,
        'join_date': datetime.utcnow().isoformat()
    }

def mock_get_stats_overview():
    """Mock statistics"""
    return {
        'total_locations': 4,
        'total_nfts': 1,
        'total_users': 1,
        'rarity_distribution': {'Common': 1, 'Rare': 2, 'Epic': 1},
        'last_updated': datetime.utcnow().isoformat()
    }

if __name__ == '__main__':
    """Run the Flask application"""
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_DEBUG', 'False').lower() == 'true'
    
    app.run(
        host='0.0.0.0',
        port=port,
        debug=debug
    )
