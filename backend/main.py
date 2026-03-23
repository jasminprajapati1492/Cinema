"""
Cinema QR Inventory Tracking System
Main FastAPI Application
"""
import os
from datetime import datetime, timedelta
from typing import List, Optional
from uuid import UUID, uuid4
from fastapi import FastAPI, Depends, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv

from database import get_supabase_client
from models import *
from auth import signup_user, login_user, get_current_user, require_admin
from pdf_generator import generate_pdf_labels

load_dotenv()

# Configuration
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5500")

# Initialize FastAPI
app = FastAPI(
    title="Cinema QR Inventory API",
    description="Production-ready QR-based inventory tracking for cinema concessions",
    version="1.0.0"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:5500", "http://127.0.0.1:5500"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ================================================
# PUBLIC ROUTES
# ================================================

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "cinema-qr-inventory"}

@app.post("/auth/signup", response_model=AuthResponse)
async def signup(signup_data: SignupRequest):
    """Create new user account"""
    return await signup_user(signup_data)

@app.post("/auth/login", response_model=AuthResponse)
async def login(login_data: LoginRequest):
    """Authenticate user and return JWT token"""
    return await login_user(login_data)

# ================================================
# ADMIN ROUTES
# ================================================

@app.get("/admin/items", response_model=List[ItemResponse])
async def get_items(current_user: dict = Depends(require_admin)):
    """Get all inventory items"""
    supabase = get_supabase_client()
    
    result = supabase.table("items").select("*").order("created_at", desc=False).execute()
    
    return result.data

@app.post("/admin/items", response_model=ItemResponse)
async def create_item(item: ItemCreate, current_user: dict = Depends(require_admin)):
    """Create new inventory item type"""
    supabase = get_supabase_client()
    
    # Check if prefix already exists
    existing = supabase.table("items").select("id").eq("prefix", item.prefix).execute()
    if existing.data:
        raise HTTPException(status_code=400, detail=f"Prefix '{item.prefix}' already exists")
    
    result = supabase.table("items").insert({
        "name": item.name,
        "prefix": item.prefix.upper()
    }).execute()
    
    return result.data[0]

@app.post("/admin/batches", response_model=BatchResponse)
async def create_batch(batch: BatchCreate, current_user: dict = Depends(require_admin)):
    """
    Generate batch of QR-coded units
    Creates unique codes like POP-001, POP-002, etc.
    """
    supabase = get_supabase_client()
    
    # Get item details
    item = supabase.table("items").select("*").eq("id", str(batch.item_id)).single().execute()
    if not item.data:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item_data = item.data
    prefix = item_data["prefix"]
    
    # Get the highest existing sequence number for this prefix
    existing = supabase.table("units").select("code").like("code", f"{prefix}-%").execute()
    
    max_seq = 0
    if existing.data:
        for unit in existing.data:
            try:
                seq = int(unit["code"].split("-")[1])
                max_seq = max(max_seq, seq)
            except:
                pass
    
    # Generate batch ID
    batch_id = uuid4()
    
    # Create units
    units_to_insert = []
    codes = []
    
    for i in range(batch.quantity):
        seq = max_seq + i + 1
        code = f"{prefix}-{seq:03d}"
        codes.append(code)
        
        units_to_insert.append({
            "item_id": str(batch.item_id),
            "code": code,
            "status": "available",
            "batch_id": str(batch_id)
        })
    
    # Bulk insert
    supabase.table("units").insert(units_to_insert).execute()
    
    return BatchResponse(
        batch_id=batch_id,
        item_id=batch.item_id,
        quantity=batch.quantity,
        codes=codes,
        message=f"Successfully created {batch.quantity} units"
    )

@app.get("/admin/batches/{batch_id}/pdf")
async def download_pdf_labels(batch_id: UUID, current_user: dict = Depends(require_admin)):
    """Generate and download PDF labels for a batch"""
    supabase = get_supabase_client()
    
    # Get all units in batch with item names
    result = supabase.table("units").select("code, items(name)").eq("batch_id", str(batch_id)).execute()
    
    if not result.data:
        raise HTTPException(status_code=404, detail="Batch not found")
    
    # Format for PDF generation
    units = [
        {
            "code": unit["code"],
            "item_name": unit["items"]["name"] if unit.get("items") else "Item"
        }
        for unit in result.data
    ]
    
    # Generate PDF
    pdf_bytes = generate_pdf_labels(units, FRONTEND_URL)
    
    return StreamingResponse(
        iter([pdf_bytes]),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=batch_{batch_id}_labels.pdf"}
    )

@app.get("/admin/dashboard", response_model=DashboardResponse)
async def get_admin_dashboard(current_user: dict = Depends(require_admin)):
    """Get admin dashboard statistics and recent activity"""
    supabase = get_supabase_client()
    
    # Get stats
    all_units = supabase.table("units").select("status").execute()
    
    total = len(all_units.data)
    available = len([u for u in all_units.data if u["status"] == "available"])
    sold = len([u for u in all_units.data if u["status"] == "sold"])
    damaged = len([u for u in all_units.data if u["status"] == "damaged"])
    
    # Sold today
    today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    sold_today_count = supabase.table("units").select("id", count="exact").eq("status", "sold").gte("sold_at", today.isoformat()).execute()
    
    stats = DashboardStats(
        total_units=total,
        available=available,
        sold=sold,
        damaged=damaged,
        sold_today=sold_today_count.count if sold_today_count.count else 0
    )
    
    # Recent activity (last 20 transactions)
    recent = supabase.table("transactions").select(
        "id, action, created_at, units(code, items(name)), profiles(name)"
    ).order("created_at", desc=True).limit(20).execute()
    
    activity = []
    for txn in recent.data:
        activity.append(RecentActivity(
            id=txn["id"],
            staff_name=txn["profiles"]["name"] if txn.get("profiles") else "Unknown",
            item_name=txn["units"]["items"]["name"] if txn.get("units") and txn["units"].get("items") else "Unknown",
            unit_code=txn["units"]["code"] if txn.get("units") else "Unknown",
            action=txn["action"],
            created_at=txn["created_at"]
        ))
    
    return DashboardResponse(stats=stats, recent_activity=activity)

@app.post("/admin/units/{code}/reset", response_model=UnitActionResponse)
async def reset_unit(code: str, current_user: dict = Depends(require_admin)):
    """Reset sold unit back to available"""
    supabase = get_supabase_client()
    
    # Get unit
    unit = supabase.table("units").select("*").eq("code", code).single().execute()
    if not unit.data:
        raise HTTPException(status_code=404, detail="Unit not found")
    
    # Update to available
    updated = supabase.table("units").update({
        "status": "available",
        "sold_at": None,
        "sold_by": None
    }).eq("code", code).execute()
    
    # Create transaction
    supabase.table("transactions").insert({
        "unit_id": unit.data["id"],
        "action": "reset",
        "user_id": current_user["user_id"]
    }).execute()
    
    return UnitActionResponse(
        success=True,
        message=f"Unit {code} reset to available",
        unit=updated.data[0] if updated.data else None
    )

@app.post("/admin/units/{code}/damage", response_model=UnitActionResponse)
async def mark_damaged(code: str, current_user: dict = Depends(require_admin)):
    """Mark unit as damaged"""
    supabase = get_supabase_client()
    
    # Get unit
    unit = supabase.table("units").select("*").eq("code", code).single().execute()
    if not unit.data:
        raise HTTPException(status_code=404, detail="Unit not found")
    
    # Update to damaged
    updated = supabase.table("units").update({
        "status": "damaged"
    }).eq("code", code).execute()
    
    # Create transaction
    supabase.table("transactions").insert({
        "unit_id": unit.data["id"],
        "action": "damaged",
        "user_id": current_user["user_id"]
    }).execute()
    
    return UnitActionResponse(
        success=True,
        message=f"Unit {code} marked as damaged",
        unit=updated.data[0] if updated.data else None
    )

# ================================================
# STAFF ROUTES
# ================================================

@app.post("/scan/{code}", response_model=ScanResponse)
async def scan_unit(code: str, current_user: dict = Depends(get_current_user)):
    """
    Scan QR code and mark unit as sold
    Prevents double-selling
    """
    supabase = get_supabase_client()
    
    # Get unit with item info
    unit = supabase.table("units").select("*, items(name)").eq("code", code).single().execute()
    
    if not unit.data:
        return ScanResponse(
            success=False,
            message=f"Invalid code: {code}"
        )
    
    unit_data = unit.data
    
    # Check status
    if unit_data["status"] == "sold":
        return ScanResponse(
            success=False,
            message=f"Already sold on {unit_data.get('sold_at', 'unknown date')}"
        )
    
    if unit_data["status"] == "damaged":
        return ScanResponse(
            success=False,
            message="This unit is marked as damaged"
        )
    
    # Mark as sold
    updated = supabase.table("units").update({
        "status": "sold",
        "sold_at": datetime.now().isoformat(),
        "sold_by": current_user["user_id"]
    }).eq("code", code).execute()
    
    # Create transaction (trigger will handle this, but we can do it explicitly)
    supabase.table("transactions").insert({
        "unit_id": unit_data["id"],
        "action": "sold",
        "user_id": current_user["user_id"]
    }).execute()
    
    return ScanResponse(
        success=True,
        message=f"Sale recorded successfully!",
        unit=updated.data[0] if updated.data else None,
        item_name=unit_data["items"]["name"] if unit_data.get("items") else "Item"
    )

@app.get("/staff/stats", response_model=StaffStats)
async def get_staff_stats(current_user: dict = Depends(get_current_user)):
    """Get personal staff statistics"""
    supabase = get_supabase_client()
    
    # Sold today by this staff
    today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    sold_today = supabase.table("units").select("id", count="exact").eq(
        "sold_by", current_user["user_id"]
    ).eq("status", "sold").gte("sold_at", today.isoformat()).execute()
    
    # Total sold by this staff
    total_sold = supabase.table("units").select("id", count="exact").eq(
        "sold_by", current_user["user_id"]
    ).eq("status", "sold").execute()
    
    # Remaining units (all available)
    remaining = supabase.table("units").select("id", count="exact").eq("status", "available").execute()
    
    return StaffStats(
        sold_today=sold_today.count if sold_today.count else 0,
        total_sold=total_sold.count if total_sold.count else 0,
        remaining_units=remaining.count if remaining.count else 0
    )

@app.get("/staff/recent", response_model=List[RecentActivity])
async def get_staff_recent_scans(current_user: dict = Depends(get_current_user)):
    """Get recent scans by current staff member"""
    supabase = get_supabase_client()
    
    recent = supabase.table("transactions").select(
        "id, action, created_at, units(code, items(name)), profiles(name)"
    ).eq("user_id", current_user["user_id"]).order("created_at", desc=True).limit(10).execute()
    
    activity = []
    for txn in recent.data:
        activity.append(RecentActivity(
            id=txn["id"],
            staff_name=current_user["name"],
            item_name=txn["units"]["items"]["name"] if txn.get("units") and txn["units"].get("items") else "Unknown",
            unit_code=txn["units"]["code"] if txn.get("units") else "Unknown",
            action=txn["action"],
            created_at=txn["created_at"]
        ))
    
    return activity

# ================================================
# RUN SERVER
# ================================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
