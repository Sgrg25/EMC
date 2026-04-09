import os
import shutil
import subprocess
import logging
from config import SMTP_SERVER, SMTP_PORT, MAIL_USERNAME, MAIL_PASSWORD, UPLOADS_DIR, BASE_DIR

logger = logging.getLogger("notification_service")

def _find_node() -> str:
    """Resolve absolute path to the node binary (handles Ubuntu 'nodejs' naming too)."""
    import glob
    candidates = [
        "/usr/bin/node",
        "/usr/bin/nodejs",
        "/usr/local/bin/node",
        "/usr/local/bin/nodejs",
    ]
    nvm_glob = os.path.expanduser("~/.nvm/versions/node/*/bin/node")
    candidates += sorted(glob.glob(nvm_glob), reverse=True)

    for candidate in candidates:
        if os.path.isfile(candidate):
            return candidate

    for name in ("node", "nodejs"):
        which = shutil.which(name)
        if which:
            return which

    logger.warning("Could not locate node binary — email notifications will fail")
    return "node"

NODE_BIN = _find_node()
logger.info(f"Using node binary: {NODE_BIN}")

class NotificationService:
    @staticmethod
    def send_photographer_invitation(email: str, event_name: str, event_link: str):
        try:
            separator = "&" if "?" in event_link else "?"
            event_link = f"{event_link}{separator}email={email}"
            
            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "photographer_notification.js")
            subject = f"Invitation: Photographer for {event_name}"
            result = subprocess.run(
                [NODE_BIN, script_path, email, subject, event_name, event_link],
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
                [NODE_BIN, script_path, email, subject, event_name, photographer_name, dashboard_url],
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
            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "invitation_service.js")
            subject = f"You're Invited: {event_name}"
            registration_url = f"{registration_url_base}/attendee-registration?eventId={event_id}"

            args = [NODE_BIN, script_path, email, subject, event_name, registration_url]
            
            if qr_code_path:
                backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
                project_root = os.path.dirname(backend_dir)
                
                relative_path = qr_code_path.lstrip('/').lstrip('\\')
                full_qr_path = os.path.join(project_root, relative_path)
                
                if not os.path.exists(full_qr_path):
                     logger.warning(f"QR code file not found at {full_qr_path}")
                     if os.path.exists(os.path.join(backend_dir, relative_path)):
                         full_qr_path = os.path.join(backend_dir, relative_path)

                logger.info(f"Using QR code path: {full_qr_path}")
                args.append(full_qr_path)

            result = subprocess.run(
                args,
                capture_output=True, text=True, encoding='utf-8'
            )
            if result.stderr.strip():
                logger.error(f"Invitation mailer stderr: {result.stderr.strip()}")
            logger.info(f"Invitation mailer stdout: {result.stdout.strip()}")
            return result.returncode == 0
        except Exception as e:
            logger.error(f"Error sending invitation email: {e}")
            return False

    @staticmethod
    def send_otp_email(email: str, otp: str):
        try:
            script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "mail_service.js")
            subject = f"Event Access Code: {otp}"
            result = subprocess.run(
                [NODE_BIN, script_path, email, subject, otp],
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
                [NODE_BIN, script_path, email, event_name, dashboard_url],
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
                [NODE_BIN, script_path, email, attendee_name, event_name, dashboard_url, str(has_matches).lower()],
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
                [NODE_BIN, script_path, email, event_name, date, time, location, dashboard_url],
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
