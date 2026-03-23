# 🎬 Cinema QR Inventory Tracking System

Production-ready QR-based inventory tracking system for cinema concessions.

## 🌟 Features

- **Admin Control Panel**: Full inventory management with item creation, batch QR generation, and analytics
- **Staff Scanner**: Mobile-optimized QR scanning with camera integration
- **Real-time Dashboard**: Live updates using Supabase Realtime
- **Zero Double-Selling**: Database-level constraints prevent duplicate scans
- **PDF Label Generation**: Printable QR code stickers in A4 format
- **Role-Based Access**: Secure admin/staff separation with RLS policies
- **Cinema-Themed UI**: Stunning dark mode with glassmorphism and premium aesthetics

## 📁 Project Structure

```
cinema-qr-inventory/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── auth.py              # Authentication & JWT
│   ├── database.py          # Supabase client
│   ├── models.py            # Pydantic models
│   ├── qr_generator.py      # QR code generation
│   ├── pdf_generator.py     # PDF label creation
│   ├── requirements.txt     # Python dependencies
│   └── .env                 # Environment variables
│
├── frontend/
│   ├── index.html           # Landing page with login/signup
│   ├── admin.html           # Admin dashboard
│   ├── staff.html           # Staff scanner
│   ├── css/
│   │   └── style.css        # Cinema-themed styles
│   ├── js/
│   │   ├── config.js        # Configuration
│   │   ├── auth.js          # Authentication module
│   │   ├── admin.js         # Admin panel logic
│   │   └── staff.js         # Scanner logic
│   └── images/
│       └── cinema-bg.jpg    # Hero background
│
└── supabase/
    ├── schema.sql           # Database tables
    ├── rls.sql              # Security policies
    └── triggers.sql         # Automated actions
```

## 🚀 Quick Start

### 1. Database Setup (Supabase)

1. Go to [Supabase Dashboard](https://app.supabase.com/)
2. Create new project or use existing
3. Navigate to SQL Editor
4. Run scripts in order:
   ```sql
   -- Run schema.sql first
   -- Then rls.sql
   -- Finally triggers.sql
   ```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Update .env with your Supabase keys
# Get service_role key from Supabase Dashboard > Settings > API

# Run server
python main.py
```

Backend will start at `http://localhost:8000`

### 3. Frontend Setup

```bash
cd frontend

# Option 1: Use Live Server (VS Code extension)
# Right-click index.html > "Open with Live Server"

# Option 2: Use Python HTTP server
python -m http.server 5500

# Option 3: Use Node.js http-server
npx http-server -p 5500
```

Frontend will be at `http://localhost:5500`

### 4. Update Configuration

**backend/.env:**
```env
SUPABASE_URL=https://ikdhxdddklkhktnkddwr.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key-here
SUPABASE_ANON_KEY=eyJhbGci...
FRONTEND_URL=http://localhost:5500
```

**frontend/js/config.js:**
```javascript
const CONFIG = {
    SUPABASE_URL: 'https://ikdhxdddklkhktnkddwr.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGci...',
    API_BASE_URL: 'http://localhost:8000',
    FRONTEND_URL: 'http://localhost:5500'
};
```

## 📱 Usage

### Admin Workflow

1. **Create Account**: Sign up with role "Admin"
2. **Create Items**: Define inventory items (Popcorn, Nachos, etc.) with prefixes
3. **Generate Batches**: Create QR-coded units (e.g., 100 popcorn tubs)
4. **Download PDF**: Print QR labels on A4 sticker sheets
5. **Monitor Dashboard**: View real-time sales, stats, and activity
6. **Manage Units**: Reset sold units or mark as damaged

### Staff Workflow

1. **Login**: Sign in with staff credentials
2. **Start Scanner**: Tap "Start Scanner" to activate camera
3. **Scan QR**: Point camera at QR code on item
4. **Confirm Sale**: Instant feedback - green for success, red for errors
5. **View Stats**: See personal sales count and remaining inventory

## 🔒 Security Features

- **Row Level Security (RLS)**: Database-level access control
- **JWT Authentication**: Secure token-based sessions
- **Role Validation**: Server-side permission checks
- **HTTPS Required**: For camera access on production
- **Service Key Protection**: Backend-only, never exposed to frontend
- **Double-Sell Prevention**: Database triggers + application logic

## 🎨 UI Features

- **Dark Cinema Theme**: Premium dark mode with gold accents
- **Glassmorphism**: Frosted glass cards with blur effects
- **Responsive Design**: Mobile-first, works on all devices
- **Micro-animations**: Smooth transitions and feedback
- **Real-time Updates**: No refresh needed
- **Loading States**: Visual feedback for all actions
- **Toast Notifications**: Success/error messages

## 🔧 API Endpoints

### Public
- `POST /auth/signup` - Create account
- `POST /auth/login` - Authenticate user

### Admin (requires admin role)
- `GET /admin/items` - List items
- `POST /admin/items` - Create item
- `POST /admin/batches` - Generate batch
- `GET /admin/batches/{id}/pdf` - Download labels
- `GET /admin/dashboard` - Get stats + activity
- `POST /admin/units/{code}/reset` - Reset unit
- `POST /admin/units/{code}/damage` - Mark damaged

### Staff (requires authentication)
- `POST /scan/{code}` - Scan QR and mark sold
- `GET /staff/stats` - Personal statistics
- `GET /staff/recent` - Recent scans

## 📊 Database Schema

**profiles**: User accounts with roles
**items**: Inventory item types
**units**: Individual QR-coded units
**transactions**: Audit log of all changes

## 🚢 Deployment

### Backend (Render/Railway)

1. Create new Web Service
2. Connect GitHub repo
3. Set build command: `pip install -r backend/requirements.txt`
4. Set start command: `cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables from `.env`

### Frontend (Netlify/Vercel)

1. Deploy `frontend` directory
2. Update `js/config.js` with production URLs
3. Ensure HTTPS (required for camera access)
4. Update CORS in backend to allow production domain

### Database

- Supabase handles scaling automatically
- Enable backups in Supabase Dashboard
- Monitor RLS policies are enabled

## 🛠 Troubleshooting

**Camera not working:**
- Ensure HTTPS (localhost works, but production needs SSL)
- Check browser permissions
- Try different browser

**Login fails:**
- Verify Supabase credentials in config files
- Check backend is running
- Inspect browser console for errors

**PDF download fails:**
- Ensure service_role key is set in backend
- Check batch ID exists
- Verify reportlab is installed

**Real-time not updating:**
- Check Supabase Realtime is enabled
- Verify anon key has correct permissions
- Inspect browser console for connection errors

## 📄 License

MIT License - Free to use and modify

## 🙏 Credits

Built with:
- FastAPI (Python)
- Supabase (PostgreSQL + Realtime)
- HTML5 QRCode Scanner
- ReportLab (PDF generation)
- Vanilla JavaScript (no frameworks)

---

**Ready to track your cinema inventory like a pro!** 🍿🎥
