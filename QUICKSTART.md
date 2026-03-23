# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Prerequisites
- Python 3.8+ installed
- Web browser (Chrome recommended for camera access)
- Supabase account (free tier works)

---

## Step 1: Database Setup (2 minutes)

1. Go to [Supabase Dashboard](https://app.supabase.com/)
2. Open your project (or create new)
3. Go to **SQL Editor**
4. Run these scripts **in order**:

```sql
-- Copy and paste from supabase/schema.sql ➜ Execute
-- Copy and paste from supabase/rls.sql ➜ Execute  
-- Copy and paste from supabase/triggers.sql ➜ Execute
```

5. Go to **Settings** > **API** and copy your **service_role** key

---

## Step 2: Backend Setup (1 minute)

**Windows:**
```batch
setup.bat
```

**Mac/Linux:**
```bash
chmod +x setup.sh
./setup.sh
```

Then update `backend\.env`:
```env
SUPABASE_SERVICE_KEY=your-service-role-key-here
```

---

## Step 3: Start Servers (1 minute)

**Terminal 1 - Backend:**
```bash
cd backend
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Mac/Linux
python main.py
```

**Terminal 2 - Frontend:**
```bash
cd frontend
python -m http.server 5500
```

---

## Step 4: Open & Use (1 minute)

1. Open browser: http://localhost:5500
2. Click **Create Account**
3. Enter details, select **Admin** role
4. Login and explore!

---

## 🎯 First Tasks

### As Admin:
1. Create item: "Popcorn Tub" with prefix "POP"
2. Generate batch: 10 units
3. Download PDF labels
4. View dashboard

### As Staff:
1. Create second account with **Staff** role
2. Login on mobile device
3. Start scanner
4. Point at QR code (or display on screen)
5. See instant feedback!

---

## 🆘 Troubleshooting

**Backend won't start?**
- Check Python version: `python --version` (need 3.8+)
- Verify .env file has all keys
- Check port 8000 is not in use

**Frontend won't connect?**
- Update `js/config.js` with correct API_BASE_URL
- Check CORS in backend allows your domain
- Open browser console for errors

**Camera not working?**
- Use HTTPS (localhost works fine)
- Check browser permissions
- Try Chrome (best compatibility)

**RLS blocking queries?**
- Verify service_role key is correct
- Check RLS scripts ran successfully
- Use Supabase dashboard to verify policies

---

## 📱 Mobile Testing

1. Find your local IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
2. Update frontend config: `http://YOUR_IP:5500`
3. Update backend config CORS to allow mobile IP
4. Open on phone: `http://YOUR_IP:5500`
5. Test scanner with real QR codes!

---

## ✅ You're Ready!

System is now running locally. For production deployment, see [README.md](file:///e:/Cineplex/README.md).
