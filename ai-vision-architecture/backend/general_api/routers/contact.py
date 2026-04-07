import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from fastapi import APIRouter, BackgroundTasks
from general_api.config import SMTP_SERVER, SMTP_PORT, MAIL_USERNAME, MAIL_PASSWORD
from general_api.schemas.contact import ContactForm

logger = logging.getLogger("contact_router")
router = APIRouter(prefix="/contact", tags=["contact"])

def send_contact_email(name: str, email: str, message: str):
    try:
        msg = MIMEMultipart()
        msg['From'] = f"Contact Form <{MAIL_USERNAME}>"
        msg['To'] = "events-contact@aidenaitechnologies.com"
        msg['Subject'] = f"New Contact Form Submission: {name}"

        body = f"""
        New Contact Form Submission:
        
        Name: {name}
        Email: {email}
        
        Message:
        {message}
        """
        msg.attach(MIMEText(body, 'plain'))

        if SMTP_PORT in [465, 993, 995]:
            with smtplib.SMTP_SSL(SMTP_SERVER, SMTP_PORT) as server:
                server.login(MAIL_USERNAME, MAIL_PASSWORD)
                server.send_message(msg)
        else:
            with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
                server.starttls()
                server.login(MAIL_USERNAME, MAIL_PASSWORD)
                server.send_message(msg)
            
        logger.info(f"Contact email sent successfully for {name}")
        return True
    except Exception as e:
        logger.error(f"Failed to send contact email: {e}")
        return False

@router.post("")
async def submit_contact_form(form_data: ContactForm, background_tasks: BackgroundTasks):
    background_tasks.add_task(send_contact_email, form_data.name, form_data.email, form_data.message)
    return {"status": "success", "message": "Message received! We will get back to you soon."}
