"""
Authentication module
Handles user signup, login, and JWT token validation
"""
import os
import time
from typing import Optional, Dict
from fastapi import HTTPException, Depends, Header
from dotenv import load_dotenv
from database import get_supabase_client
from models import SignupRequest, LoginRequest, AuthResponse

load_dotenv()

SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")

async def signup_user(signup_data: SignupRequest) -> AuthResponse:
    """
    Create new user and profile using admin API
    """
    supabase = get_supabase_client()
    
    try:
        # Use admin API to create user (bypasses email confirmation)
        admin_response = supabase.auth.admin.create_user({
            "email": signup_data.email,
            "password": signup_data.password,
            "email_confirm": True,  # Auto-confirm email
            "user_metadata": {
                "name": signup_data.name,
                "role": signup_data.role
            }
        })
        
        if not admin_response.user:
            raise HTTPException(status_code=400, detail="Failed to create user")
        
        user = admin_response.user
        
        # Wait a moment for auth.users to be fully committed
        time.sleep(0.5)
        
        # Check if profile exists (trigger may have created it)
        profile = supabase.table("profiles").select("*").eq("id", str(user.id)).execute()
        
        if not profile.data:
            # Manually insert profile
            try:
                supabase.table("profiles").insert({
                    "id": str(user.id),
                    "name": signup_data.name,
                    "role": signup_data.role
                }).execute()
            except Exception as profile_err:
                print(f"Profile insert error (may already exist): {profile_err}")
        
        # Now sign in to get a session token
        login_response = supabase.auth.sign_in_with_password({
            "email": signup_data.email,
            "password": signup_data.password
        })
        
        access_token = ""
        if login_response.session:
            access_token = login_response.session.access_token
        
        return AuthResponse(
            access_token=access_token,
            user_id=str(user.id),
            email=user.email,
            role=signup_data.role,
            name=signup_data.name
        )
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

async def login_user(login_data: LoginRequest) -> AuthResponse:
    """
    Authenticate user and return JWT token with role
    """
    supabase = get_supabase_client()
    
    try:
        # Sign in with Supabase Auth
        auth_response = supabase.auth.sign_in_with_password({
            "email": login_data.email,
            "password": login_data.password
        })
        
        if not auth_response.user:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        user = auth_response.user
        
        # Fetch profile to get role
        profile = supabase.table("profiles").select("*").eq("id", user.id).single().execute()
        
        if not profile.data:
            raise HTTPException(status_code=404, detail="Profile not found")
        
        return AuthResponse(
            access_token=auth_response.session.access_token if auth_response.session else "",
            user_id=str(user.id),
            email=user.email,
            role=profile.data["role"],
            name=profile.data["name"]
        )
    
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))

async def get_current_user(authorization: Optional[str] = Header(None)) -> Dict:
    """
    Validate JWT token and return user info
    Dependency for protected routes
    """
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    try:
        # Extract token from "Bearer <token>"
        token = authorization.replace("Bearer ", "")
        
        # Verify with Supabase
        supabase = get_supabase_client()
        user_response = supabase.auth.get_user(token)
        
        if not user_response.user:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = user_response.user
        
        # Fetch profile
        profile = supabase.table("profiles").select("*").eq("id", user.id).single().execute()
        
        if not profile.data:
            raise HTTPException(status_code=404, detail="Profile not found")
        
        return {
            "user_id": str(user.id),
            "email": user.email,
            "role": profile.data["role"],
            "name": profile.data["name"]
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Token validation failed: {str(e)}")

async def require_admin(current_user: Dict = Depends(get_current_user)) -> Dict:
    """
    Ensure current user is admin
    Dependency for admin-only routes
    """
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user
