# BulkMail Pro 🚀

A professional, high-performance bulk email dispatcher with a premium glassmorphism dashboard. Built for scale, security, and deliverability.

## 🌟 Features
- **CSV/Excel Support**: Bulk upload recipients with personalized tags like `{{name}}`.
- **Multi-Provider**: Integration for SMTP, Brevo, and SendGrid APIs.
- **Real-time Dashboard**: Live progress tracking via Socket.io.
- **Anti-Spam Engine**: Configurable delays between emails to ensure high deliverability.
- **Attachments**: Support for PDF, DOCX, and Images.
- **Database Persistence**: MongoDB backend for campaign history and analytics.

## 🛠️ Setup Instructions

### Prerequisites
- Python 3.9+
- Node.js 18+
- MongoDB instance (Local or Atlas)

### Backend Setup
1. `cd backend`
2. Create a virtual environment: `python -m venv venv`
3. Activate: `venv\Scripts\activate` (Windows) or `source venv/bin/activate` (Mac/Linux)
4. Install dependencies: `pip install -r requirements.txt`
5. Create a `.env` file based on `config.py` template:
   ```env
   MONGO_URI=mongodb+srv://...
   SMTP_SERVER=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USERNAME=your-email@gmail.com
   SMTP_PASSWORD=your-app-password
   BREVO_API_KEY=xkeysib-...
   ```
6. Run: `python main.py`

### Frontend Setup
1. `cd frontend`
2. `npm install`
3. `npm run dev`

## 🐳 Docker Setup
Run the entire stack with one command:
```bash
docker-compose up --build
```

## 🔒 Security Best Practices
- **Never** commit your `.env` file to version control.
- Use **App Passwords** for SMTP instead of your primary account password.
- Set a reasonable **Delay** (5s+) for campaigns exceeding 100 recipients.
- Regularly rotate your API keys.

## 📈 Scalability
This application uses non-blocking IO and background threading for dispatching. For massive campaigns (10k+), consider migrating the `threading` logic to **Celery + Redis** for better queue management.

---
Built with ❤️ for professional marketers.
