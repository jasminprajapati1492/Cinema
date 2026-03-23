"""
PDF Label generation module
Creates printable A4 sheets with QR code labels
"""
import io
from typing import List, Dict
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from qr_generator import generate_qr_bytes

def generate_pdf_labels(units: List[Dict], frontend_url: str) -> bytes:
    """
    Generate A4 PDF with QR code labels in grid format
    
    Args:
        units: List of unit dicts with 'code' and 'item_name'
        frontend_url: Base URL for QR code generation
    
    Returns:
        PDF bytes
    """
    buffer = io.BytesIO()
    
    # A4 dimensions
    page_width, page_height = A4
    
    # Label grid configuration
    labels_per_row = 3
    labels_per_col = 7
    labels_per_page = labels_per_row * labels_per_col
    
    # Label dimensions
    label_width = page_width / labels_per_row
    label_height = page_height / labels_per_col
    
    # QR code size
    qr_size = 50 * mm
    
    # Create PDF
    c = canvas.Canvas(buffer, pagesize=A4)
    
    # Process units in batches of labels_per_page
    for page_idx in range(0, len(units), labels_per_page):
        page_units = units[page_idx:page_idx + labels_per_page]
        
        for idx, unit in enumerate(page_units):
            # Calculate position
            row = idx // labels_per_row
            col = idx % labels_per_row
            
            x = col * label_width + (label_width - qr_size) / 2
            y = page_height - (row + 1) * label_height + (label_height - qr_size) / 2
            
            # Generate QR code
            qr_bytes = generate_qr_bytes(unit['code'], frontend_url)
            qr_image = ImageReader(io.BytesIO(qr_bytes))
            
            # Draw QR code
            c.drawImage(qr_image, x, y, width=qr_size, height=qr_size)
            
            # Draw item name
            c.setFont("Helvetica-Bold", 10)
            c.drawCentredString(
                col * label_width + label_width / 2,
                y - 15,
                unit.get('item_name', 'Item')
            )
            
            # Draw code
            c.setFont("Helvetica", 8)
            c.drawCentredString(
                col * label_width + label_width / 2,
                y - 25,
                unit['code']
            )
        
        # Add new page if more units remain
        if page_idx + labels_per_page < len(units):
            c.showPage()
    
    c.save()
    buffer.seek(0)
    
    return buffer.read()
