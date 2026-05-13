from flask import Blueprint, request, jsonify
from main import db
from app.services.mail_service import MailService
from config import Config
import pandas as pd
import os
from bson import ObjectId
import threading

campaign_bp = Blueprint('campaigns', __name__)
mail_service = MailService(Config.__dict__)

@campaign_bp.route('/create', methods=['POST'])
def create_campaign():
    data = request.form
    recipients_file = request.files.get('recipients')
    attachments = request.files.getlist('attachments')
    
    if not recipients_file:
        return jsonify({'error': 'Recipients file is required'}), 400
        
    # Save file and parse recipients
    file_path = os.path.join(Config.UPLOAD_FOLDER, recipients_file.filename)
    recipients_file.save(file_path)
    
    if file_path.endswith('.csv'):
        df = pd.read_csv(file_path)
    else:
        df = pd.read_excel(file_path)
    
    recipients = df.to_dict('records')
    
    # Save attachments
    attachment_paths = []
    for att in attachments:
        path = os.path.join(Config.UPLOAD_FOLDER, att.filename)
        att.save(path)
        attachment_paths.append(path)
    
    campaign = {
        'name': data.get('name'),
        'subject': data.get('subject'),
        'body': data.get('body'),
        'recipients_count': len(recipients),
        'status': 'pending',
        'created_at': os.path.getctime(file_path),
        'provider': data.get('provider', 'smtp'),
        'delay': int(data.get('delay', 2))
    }
    
    result = db.campaigns.insert_one(campaign)
    campaign_id = str(result.inserted_id)
    
    # Start processing in background
    thread = threading.Thread(
        target=mail_service.process_campaign,
        args=(campaign_id, recipients, campaign['subject'], campaign['body'], campaign['delay'], campaign['provider'])
    )
    thread.start()
    
    return jsonify({'message': 'Campaign started', 'campaign_id': campaign_id}), 201

@campaign_bp.route('/stats', methods=['GET'])
def get_stats():
    campaigns = list(db.campaigns.find().sort('created_at', -1))
    for c in campaigns:
        c['_id'] = str(c['_id'])
    return jsonify(campaigns)
