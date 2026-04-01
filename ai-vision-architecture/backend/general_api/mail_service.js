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
 * OTP VERIFICATION MAIL SENDER
 * ================================
 */
const sendOtpEmail = async (to, subject, otp) => {
    const transporter = nodemailer.createTransport(SMTP_CONFIG);

    const mailOptions = {
        from: `"Event Management Company" <${SMTP_CONFIG.auth.user}>`,
        to,
        subject: subject || `Event Access Code: ${otp}`,
        text: `Your event access code is: ${otp}. Please enter this 6-digit code to verify your identity.`,
        html: `
            <div style="background-color: #f1f5f9; padding: 60px 20px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #334155; line-height: 1.6;">
                <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);">
                    
                    <!-- Premium Header -->
                    <div style="background: linear-gradient(135deg, #F97316 0%, #EA580C 100%); padding: 50px 40px; text-align: center;">
                        <div style="background: rgba(255, 255, 255, 0.2); backdrop-filter: blur(10px); display: inline-block; padding: 8px 20px; border-radius: 100px; border: 1px solid rgba(255, 255, 255, 0.3); margin-bottom: 24px;">
                            <span style="color: #ffffff; font-size: 12px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase;">Identity Verification</span>
                        </div>
                        <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">
                            Access Code
                        </h1>
                    </div>

                    <div style="padding: 40px; text-align: center;">
                        <p style="margin-bottom: 24px; font-size: 16px; color: #64748b;">
                            Please use the following single-use access code to securely log in.
                        </p>
                        
                        <!-- OTP Display Box -->
                        <div style="background-color: #f8fafc; padding: 30px; border-radius: 20px; border: 2px dashed #FED7AA; margin-bottom: 40px; text-align: center; display: inline-block;">
                            <span style="font-size: 42px; font-weight: 800; letter-spacing: 8px; color: #1e293b; font-family: monospace;">${otp}</span>
                        </div>

                        <p style="margin: 0; font-size: 14px; background: #FFF7ED; color: #C2410C; padding: 12px 20px; border-radius: 12px; font-weight: 600; display: inline-block;">
                            ⚠️ Never share this code with anyone.
                        </p>
                    </div>

                <!-- Modern Footer -->
                <div style="background-color: #0f172a; padding: 40px; text-align: center;">
                    <p style="margin: 0; font-size: 14px; color: #94a3b8; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 12px;">Event Management Company</p>
                    <div style="height: 1px; background: rgba(255,255,255,0.1); width: 80px; margin: 0 auto 20px;"></div>
                    <p style="margin: 0; font-size: 12px; color: #475569;">
                        &copy; ${new Date().getFullYear()} Event Management Company. Professional intelligence for professional events.
                    </p>
                </div>
            </div>
        </div>
        `,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ OTP email sent:', info.messageId);
        return true;
    } catch (err) {
        console.error('❌ OTP email failed:', err.message);
        return false;
    }
};

/**
 * ================================
 * CLI ENTRY POINT
 * ================================
 */
const args = process.argv.slice(2);

if (args.length < 3) {
    console.error('Usage: node mail_service.js <to> <subject> <otp>');
    process.exit(1);
}

const [to, subject, otp] = args;

(async () => {
    const success = await sendOtpEmail(to, subject, otp);
    process.exit(success ? 0 : 1);
})();
