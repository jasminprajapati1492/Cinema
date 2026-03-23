"""
QR Code generation module
Creates QR codes encoding scan URLs
"""
import qrcode
import io
import base64
from typing import Optional

def generate_qr_code(code: str, frontend_url: str) -> str:
    """
    Generate QR code for a unit code
    
    Args:
        code: Unit code (e.g., POP-001)
        frontend_url: Base URL of frontend (e.g., https://yourapp.com)
    
    Returns:
        Base64-encoded PNG image
    """
    # Create scan URL that will be encoded in QR
    scan_url = f"{frontend_url}/scan/{code}"
    
    # Generate QR code
    qr = qrcode.QRCode(
        version=1,  # Controls size (1-40)
        error_correction=qrcode.constants.ERROR_CORRECT_H,  # High error correction
        box_size=10,
        border=4,
    )
    
    qr.add_data(scan_url)
    qr.make(fit=True)
    
    # Create image
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    buffer.seek(0)
    
    img_base64 = base64.b64encode(buffer.read()).decode()
    
    return f"data:image/png;base64,{img_base64}"

def generate_qr_bytes(code: str, frontend_url: str) -> bytes:
    """
    Generate QR code as raw bytes (for PDF embedding)
    
    Args:
        code: Unit code
        frontend_url: Base URL of frontend
    
    Returns:
        PNG bytes
    """
    scan_url = f"{frontend_url}/scan/{code}"
    
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    
    qr.add_data(scan_url)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    buffer.seek(0)
    
    return buffer.read()
