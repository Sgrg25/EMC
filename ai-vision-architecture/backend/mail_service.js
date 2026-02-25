import nodemailer from 'nodemailer';

/**
 * ================================
 * HARD-CODED SMTP CONFIG
 * ================================
 * NOTE:
 * - Special characters in passwords are SAFE
 * - Just wrap the string in quotes
 * - Avoid backticks unless you really mean template literals
 */

const SMTP_CONFIG = {
    host: 'mail.digitalnexusai.com',
    port: 587,              // 465 → secure:true | 587 → secure:false
    secure: false,
    auth: {
        user: 'admissions@digitalnexusai.com',
        pass: 'Nanite12#', // special chars are totally fine
    },
};

/**
 * ================================
 * MAIL SENDER
 * ================================
 */
const sendEmail = async (to, subject, code) => {
    const transporter = nodemailer.createTransport(SMTP_CONFIG);

    const mailOptions = {
        from: `"Event Management Company" <${SMTP_CONFIG.auth.user}>`,
        to,
        subject,
        text: `Your authentication code is: ${code}`,
        html: `
            <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                <h2 style="color: #4CAF50;">Authentication Code</h2>
                <p>Hello,</p>
                <p>Your authentication code for the Event Management Company portal is:</p>
                <h1 style="color: #4CAF50; font-size: 32px; letter-spacing: 6px;">
                    ${code}
                </h1>
                <p style="color: #666; font-size: 14px;">
                    This code expires in <strong>10 minutes</strong>.
                </p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="https://events.digitalnexusai.com/ZAF/" style="background-color: #4CAF50; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                        Go to Portal
                    </a>
                </div>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="font-size: 12px; color: #999;">
                    If you didn’t request this, you can safely ignore this email.
                </p>
            </div>
        `,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Email sent:', info.messageId);
        return true;
    } catch (err) {
        console.error('❌ Email send failed:', err.message);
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
    console.error('Usage: node mail_service.js <to> <subject> <code>');
    process.exit(1);
}

const [to, subject, code] = args;

(async () => {
    const success = await sendEmail(to, subject, code);
    process.exit(success ? 0 : 1);
})();
