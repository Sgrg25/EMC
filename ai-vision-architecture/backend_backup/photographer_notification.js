import nodemailer from 'nodemailer';

/**
 * ================================
 * HARD-CODED SMTP CONFIG
 * ================================
 */
const SMTP_CONFIG = {
    host: 'mail.digitalnexusai.com',
    port: 587,
    secure: false,
    auth: {
        user: 'admissions@digitalnexusai.com',
        pass: 'Nanite12#',
    },
};

/**
 * ================================
 * MAIL SENDER
 * ================================
 */
const sendEmail = async (to, subject, eventName, eventLink) => {
    const transporter = nodemailer.createTransport(SMTP_CONFIG);

    const mailOptions = {
        from: `"Event Management Company" <${SMTP_CONFIG.auth.user}>`,
        to,
        subject,
        text: `You have been officially invited as a photographer for ${eventName}. Please upload the event photos here: ${eventLink}`,
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <style>
                    body { margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f4f7; }
                    .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
                    .email-wrapper { background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                    .header { background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 32px; text-align: center; }
                    .header h1 { margin: 0; color: #ffffff; font-size: 24px; font-weight: 600; letter-spacing: 0.5px; }
                    .content { padding: 40px 32px; color: #334155; line-height: 1.6; }
                    .content h2 { margin-top: 0; color: #1e293b; font-size: 20px; font-weight: 700; }
                    .event-card { background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 24px; margin: 24px 0; border-radius: 4px; }
                    .event-name { font-size: 18px; font-weight: 700; color: #1e293b; display: block; margin-bottom: 4px; }
                    .btn-container { text-align: center; margin-top: 32px; margin-bottom: 16px; color: #ffffff;}
                    .btn { display: inline-block; background-color: #2563eb; color: #ffffff !important; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-weight: 600; font-size: 16px; transition: background-color 0.2s; }
                    .footer { text-align: center; padding: 24px; color: #94a3b8; font-size: 12px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="email-wrapper">
                        <div class="header">
                            <h1>Photographer Invitation</h1>
                        </div>
                        
                        <div class="content">
                            <p>Hello,</p>
                            <p>You have been officially invited to join the team as a photographer for an upcoming event.</p>
                            
                            <div class="event-card">
                                <span style="display: block; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; margin-bottom: 8px;">Event Assignment</span>
                                <span class="event-name">${eventName}</span>
                            </div>

                            <p>Your expertise is requested to capture the moments. Please use the button below to access your secure portal where you can upload and manage photos for this event.</p>
                            
                            <div class="btn-container">
                                <a href="${eventLink}" class="btn">Go to Photographer Dashboard</a>
                            </div>
                            
                            <p style="font-size: 14px; color: #64748b; margin-top: 32px;">
                                <strong>Note:</strong> You will need to log in with your submitted credentials to access the upload dashboard.
                            </p>
                        </div>
                    </div>
                    
                    <div class="footer">
                        <p>© 2026 Event Management Company. All rights reserved.</p>
                        <p>This is an automated system message. Please do not reply directly to this email.</p>
                    </div>
                </div>
            </body>
            </html>
        `,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Notification sent:', info.messageId);
        return true;
    } catch (err) {
        console.error('❌ Notification failed:', err.message);
        return false;
    }
};

/**
 * ================================
 * CLI ENTRY POINT
 * ================================
 */
const args = process.argv.slice(2);

if (args.length < 4) {
    console.error('Usage: node photographer_notification.js <to> <subject> <event_name> <event_link>');
    process.exit(1);
}

const [to, subject, eventName, eventLink] = args;

(async () => {
    const success = await sendEmail(to, subject, eventName, eventLink);
    process.exit(success ? 0 : 1);
})();
