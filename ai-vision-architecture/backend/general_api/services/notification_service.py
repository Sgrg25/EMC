import os
import subprocess
import logging
import hashlib
import qrcode
from config import SMTP_SERVER, SMTP_PORT, MAIL_USERNAME, MAIL_PASSWORD, UPLOADS_DIR, BASE_DIR

logger = logging.getLogger("notification_service")

class NotificationService:
    @staticmethod
    def send_photographer_invitation(email: str, event_name: str, event_link: str):
        try:
            separator = "&" if "?" in event_link else "?"
            event_link = f"{event_link}{separator}email={email}"
            
            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "photographer_notification.js")
            subject = f"Invitation: Photographer for {event_name}"
            result = subprocess.run(
                ["node", script_path, email, subject, event_name, event_link],
                capture_output=True, text=True, encoding='utf-8'
            )
            logger.info(f"Node.js mailer stdout: {result.stdout.strip()}")
            if result.stderr.strip():
                logger.error(f"Node.js mailer stderr: {result.stderr.strip()}")
            if result.returncode == 0:
                logger.info(f"Photographer notification sent to {email}")
            else:
                logger.error(f"Failed to send photographer notification (exit {result.returncode}): {result.stderr}")
        except Exception as e:
            logger.error(f"Error in photographer notification: {e}")

    @staticmethod
    def send_organizer_upload_complete(email: str, event_name: str, photographer_name: str, dashboard_url: str):
        try:
            separator = "&" if "?" in dashboard_url else "?"
            dashboard_url = f"{dashboard_url}{separator}email={email}"
            
            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "organizer_notification.js")
            subject = f"Upload Complete: {event_name}"
            result = subprocess.run(
                ["node", script_path, email, subject, event_name, photographer_name, dashboard_url],
                capture_output=True, text=True, encoding='utf-8'
            )
            logger.info(f"Node.js mailer stdout: {result.stdout.strip()}")
            if result.stderr.strip():
                logger.error(f"Node.js mailer stderr: {result.stderr.strip()}")
            if result.returncode == 0:
                logger.info(f"Organizer notification sent to {email}")
            else:
                logger.error(f"Failed to send organizer notification (exit {result.returncode}): {result.stderr}")
        except Exception as e:
            logger.error(f"Error in organizer notification: {e}")

    @staticmethod
    def send_guest_invitation(email: str, event_name: str, event_id: int, registration_url_base: str, qr_code_path: str = None):
        try:
            # 1. Generate unique registration URL with email pre-filled
            registration_url = f"{registration_url_base}/attendee-registration?eventId={event_id}&email={email}"
            logger.info(f"Generated Guest Invitation URL: {registration_url}")

            # 2. Generate a personalized QR code for this guest
            try:
                # Create invites directory if it doesn't exist
                invites_qr_dir = os.path.join(UPLOADS_DIR, "qrcodes", "invites")
                os.makedirs(invites_qr_dir, exist_ok=True)

                # Create a unique filename based on event and email hash to avoid collisions and reuse if sent again
                email_hash = hashlib.md5(email.lower().strip().encode()).hexdigest()[:8]
                personal_qr_filename = f"invite_{event_id}_{email_hash}.png"
                personal_qr_path = os.path.join(invites_qr_dir, personal_qr_filename)

                # Generate and save the QR code
                img = qrcode.make(registration_url).convert('RGB')
                img.save(personal_qr_path)
                
                # Use this personal QR code for the attachment
                qr_to_attach = personal_qr_path
                logger.info(f"Generated personalized QR code: {personal_qr_path}")
            except Exception as qr_err:
                logger.error(f"Failed to generate personal QR code: {qr_err}. Falling back to default.")
                # Fallback to the generic event QR code if personal generation fails
                if qr_code_path:
                    relative_path = qr_code_path.lstrip('/').lstrip('\\')
                    qr_to_attach = os.path.join(BASE_DIR, relative_path)
                else:
                    qr_to_attach = None

            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "invitation_service.js")
            subject = f"You are invited to {event_name}"
            
            args = ["node", script_path, email, subject, event_name, registration_url]
            if qr_to_attach and os.path.exists(qr_to_attach):
                args.append(qr_to_attach)

            result = subprocess.run(
                args,
                capture_output=True, text=True, encoding='utf-8'
            )
            logger.info(f"Node.js invitation mailer stdout: {result.stdout.strip()}")
            if result.stderr.strip():
                logger.error(f"Node.js invitation mailer stderr: {result.stderr.strip()}")
            if result.returncode == 0:
                logger.info(f"Guest invitation sent to {email}")
            else:
                logger.error(f"Failed to send guest invitation (exit {result.returncode}): {result.stderr}")
        except Exception as e:
            logger.error(f"Error in guest invitation: {e}")

    @staticmethod
    def send_otp_email(email: str, otp: str):
        try:
            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "mail_service.js")
            subject = f"Event Access Code: {otp}"
            result = subprocess.run(
                ["node", script_path, email, subject, otp],
                capture_output=True, text=True, encoding='utf-8'
            )
            if result.stderr.strip():
                logger.error(f"OTP mailer stderr: {result.stderr.strip()}")
            logger.info(f"OTP mailer stdout: {result.stdout.strip()}")
            return result.returncode == 0
        except Exception as e:
            logger.error(f"Error sending OTP email: {e}")
            return False

    @staticmethod
    def send_organizer_processing_complete(email: str, event_name: str, dashboard_url: str):
        try:
            separator = "&" if "?" in dashboard_url else "?"
            dashboard_url = f"{dashboard_url}{separator}email={email}"
            
            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "completion_service.js")
            result = subprocess.run(
                ["node", script_path, email, event_name, dashboard_url],
                capture_output=True, text=True, encoding='utf-8'
            )
            if result.returncode == 0:
                logger.info(f"Organizer processing completion email sent to {email}")
            else:
                logger.error(f"Failed to send organizer processing notification: {result.stderr}")
        except Exception as e:
            logger.error(f"Error in organizer processing notification: {e}")

    @staticmethod
    def send_attendee_processing_complete(email: str, attendee_name: str, event_name: str, dashboard_url: str, has_matches: bool):
        try:
            separator = "&" if "?" in dashboard_url else "?"
            dashboard_url = f"{dashboard_url}{separator}email={email}"
            
            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "attendee_notification.js")
            result = subprocess.run(
                ["node", script_path, email, attendee_name, event_name, dashboard_url, str(has_matches).lower()],
                capture_output=True, text=True, encoding='utf-8'
            )
            if result.returncode == 0:
                logger.info(f"Attendee processing completion email sent to {email}")
            else:
                logger.error(f"Failed to send attendee processing notification: {result.stderr}")
        except Exception as e:
            logger.error(f"Error in attendee processing notification: {e}")

    @staticmethod
    def send_event_creation_confirmation(email: str, event_name: str, date: str, time: str, location: str, dashboard_url: str):
        try:
            separator = "&" if "?" in dashboard_url else "?"
            dashboard_url = f"{dashboard_url}{separator}email={email}"
            
            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "event_creation_notification.js")
            result = subprocess.run(
                ["node", script_path, email, event_name, date, time, location, dashboard_url],
                capture_output=True, text=True, encoding='utf-8'
            )
            if result.returncode == 0:
                logger.info(f"Event creation confirmation email sent to {email}")
            else:
                logger.error(f"Failed to send event creation confirmation: {result.stderr}")
        except Exception as e:
            logger.error(f"Error in event creation confirmation: {e}")

# Singleton instance
notification_service = NotificationService()
