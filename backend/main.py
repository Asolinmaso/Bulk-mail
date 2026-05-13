from flask import Flask
from flask_cors import CORS
from flask_socketio import SocketIO
from config import Config
from pymongo import MongoClient

socketio = SocketIO(cors_allowed_origins="*")
db = None

def create_app():
    global db
    app = Flask(__name__)
    app.config.from_object(Config)
    
    CORS(app)
    socketio.init_app(app)
    
    client = MongoClient(app.config['MONGO_URI'])
    db = client.get_database()
    
    # Ensure upload directory exists
    if not os.path.exists(app.config['UPLOAD_FOLDER']):
        os.makedirs(app.config['UPLOAD_FOLDER'])
    
    # Register Blueprints
    from app.routes.campaigns import campaign_bp
    app.register_blueprint(campaign_bp, url_prefix='/api/campaigns')
    
    return app

if __name__ == '__main__':
    import os
    app = create_app()
    socketio.run(app, debug=True, port=5000)
