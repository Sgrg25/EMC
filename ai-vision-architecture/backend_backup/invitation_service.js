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
 * INVITATION MAIL SENDER
 * ================================
 */
const sendInvitation = async (to, subject, eventName, registrationUrl, qrCodePath) => {
    const transporter = nodemailer.createTransport(SMTP_CONFIG);

    const attachments = [];
    let qrHtml = '';

    if (qrCodePath) {
        attachments.push({
            filename: 'qrcode.png',
            path: qrCodePath,
            cid: 'qrcode'
        });
        qrHtml = `
            <div style="margin: 35px 0; padding: 20px 15px; background-color: #f0fdfa; border-radius: 16px; border-left: 4px solid #0d9488; text-align: center; box-sizing: border-box; width: 100%;">
                <p style="font-size: 15px; color: #115e59; margin-bottom: 20px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;">Digital Access Key</p>
                <div style="background-color: #ffffff; padding: 15px; border-radius: 20px; display: inline-block; box-shadow: 0 10px 15px -3px rgba(13, 148, 136, 0.1); border: 1px solid #ccfbf1; box-sizing: border-box; max-width: 100%;">
                    <img src="cid:qrcode" alt="Event QR Code" style="width: 100%; max-width: 190px; height: auto; display: block; margin: 0 auto;" />
                </div>
                <p style="margin-top: 15px; font-size: 13px; color: #5fb3b1;">Scan this at the entrance for instant check-in</p>
            </div>
        `;
    }

    const mailOptions = {
        from: `"Event Management Company" <${SMTP_CONFIG.auth.user}>`,
        to,
        subject,
        text: `Invitation: ${eventName}. Access your portal: ${registrationUrl}`,
        html: `
            <div style="background-color: #f8fafc; padding: 50px 15px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #334155; line-height: 1.6;">
                <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.08);">
                    
                    <!-- Gradient Header Card -->
                    <div style="background: linear-gradient(135deg, #10b981 0%, #06b6d4 100%); padding: 40px 20px; text-align: center;">
                        <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">
                            <span style="font-size: 32px; vertical-align: middle; margin-right: 10px;">✨</span> You're on the Guest List!
                        </h1>
                        <p style="color: rgba(255,255,255,0.9); margin-top: 12px; font-size: 16px; font-weight: 500;">Your Journey into AI Vision Begins</p>
                    </div>

                    <div style="padding: 30px 20px;">
                        <h2 style="margin-top: 0; font-size: 22px; font-weight: 700; color: #0f172a; margin-bottom: 20px;">Greetings,</h2>
                        <p style="margin-bottom: 28px; font-size: 16px; color: #475569;">
                            We are delighted to confirm your invitation to <strong style="color: #0d9488;">${eventName}</strong>. Get ready for a seamless experience where your moments are captured with cutting-edge precision.
                        </p>
                        
                        <!-- Invitation Overview Card -->
                        <div style="background-color: #f0f9ff; padding: 25px; border-radius: 16px; border-left: 5px solid #0ea5e9; margin-bottom: 30px;">
                            <h3 style="margin-top: 0; color: #0369a1; font-size: 16px; font-weight: 700; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 0.5px;">Invitation Overview</h3>
                            <div style="font-size: 15px; color: #1e40af;">
                                <div style="margin-bottom: 8px;"><strong>Status:</strong> Priority Access</div>
                                <div style="margin-bottom: 8px;"><strong>Role:</strong> Honored Guest</div>
                                <div><strong>Date Issued:</strong> ${new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</div>
                            </div>
                        </div>

                        <!-- Benefits Section -->
                        <div style="background-color: #fffbeb; padding: 25px; border-radius: 16px; border-left: 5px solid #f59e0b; margin-bottom: 35px;">
                            <h3 style="margin-top: 0; color: #b45309; font-size: 16px; font-weight: 700; margin-bottom: 15px;"><span style="margin-right: 8px;">📝</span> What to expect?</h3>
                            <ul style="margin: 0; padding-left: 20px; color: #92400e; font-size: 14px;">
                                <li style="margin-bottom: 10px;"><strong>Instant Recognition:</strong> Our AI will identify you across all event captures.</li>
                                <li style="margin-bottom: 10px;"><strong>Private Gallery:</strong> Access your personalized photo stream in real-time.</li>
                                <li style="margin-bottom: 10px;"><strong>Secure Entry:</strong> Skip the long lines with your digital access key.</li>
                                <li><strong>Full Privacy:</strong> You maintain complete control over your biometric data.</li>
                            </ul>
                        </div>

                        ${qrHtml}

                        <p style="margin-top: 35px; font-size: 15px; color: #64748b; text-align: center; margin-bottom: 40px;">
                            Please complete your registration via the secure link below:
                        </p>

                        <div style="text-align: center;">
                            <a href="${registrationUrl}" style="background: linear-gradient(135deg, #10b981 0%, #06b6d4 100%); color: #ffffff !important; padding: 18px 45px; text-decoration: none; border-radius: 50px; font-weight: 700; font-size: 16px; display: inline-block; box-shadow: 0 10px 20px -5px rgba(16, 185, 129, 0.4);">
                                Secure My Access
                            </a>
                        </div>
                    </div>

                    <div style="background-color: #1a202c; padding: 30px 20px; text-align: center;">
                        <p style="margin: 0 0 15px; font-size: 14px; color: #718096; font-weight: 600; letter-spacing: 2px; text-transform: uppercase;">Event Management Company</p>
                        <p style="margin: 0; font-size: 12px; color: #4a5568;">
                            &copy; ${new Date().getFullYear()} Event Management Company. Crafted for exclusivity and intelligence.
                        </p>
                    </div>
                </div>
            </div>
        `,
        attachments
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Invitation sent:', info.messageId);
        return true;
    } catch (err) {
        console.error('❌ Invitation send failed:', err.message);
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
    console.error('Usage: node invitation_service.js <to> <subject> <event_name> <registration_url> [qr_code_path]');
    process.exit(1);
}

const [to, subject, eventName, registrationUrl, qrCodePath] = args;

(async () => {
    const success = await sendInvitation(to, subject, eventName, registrationUrl, qrCodePath);
    process.exit(success ? 0 : 1);
})();
