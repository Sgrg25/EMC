import nodemailer from 'nodemailer';

/**
 * ================================
 * HARD-CODED SMTP CONFIG
 * ================================
 */
const SMTP_CONFIG = {
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
        user: 'aidenaicommunications@gmail.com',
        pass: 'ysnuxtvlpyofloat',
    },
};

/**
 * ================================
 * INVITATION MAIL SENDER
 * ================================
 */
const sendInvitation = async (to, subject, eventName, registrationUrl, qrCodePath) => {
    const transporter = nodemailer.createTransport(SMTP_CONFIG);

    // const attachments = [];
    // let qrHtml = '';

    // if (qrCodePath) {
    //     attachments.push({
    //         filename: 'qrcode.png',
    //         path: qrCodePath,
    //         cid: 'qrcode'
    //     });
    //     qrHtml = `
    //         <!-- Digital Access Key Card -->
    //         <div style="background-color: #FFF7ED; padding: 25px; border-radius: 16px; border-left: 6px solid #F97316; margin-bottom: 35px; text-align: center;">
    //             <h3 style="margin-top: 0; color: #1E293B; font-size: 18px; font-weight: 800; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 1px;">DIGITAL ACCESS KEY</h3>
    //             <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
    //                 <tr>
    //                     <td align="center">
    //                         <div style="background-color: #ffffff; padding: 15px; border-radius: 20px; display: inline-block; box-shadow: 0 10px 15px -3px rgba(249, 115, 22, 0.1); border: 1px solid #FFEDD5; margin-bottom: 20px;">
    //                             <img src="cid:qrcode" alt="Event QR Code" style="width: 200px; height: 200px; max-width: 100%; display: block;" />
    //                         </div>
    //                     </td>
    //                 </tr>
    //             </table>
    //             <p style="margin: 0; font-size: 14px; color: #64748B; font-weight: 600;">Scan this at the entrance for instant check-in</p>
    //         </div>
    //     `;
    // } else {
    //     // Fallback placeholder if no QR path provided
    //     qrHtml = `
    //         <div style="background-color: #FFF7ED; padding: 25px; border-radius: 16px; border-left: 6px solid #F97316; margin-bottom: 35px; text-align: center;">
    //             <h3 style="margin-top: 0; color: #1E293B; font-size: 18px; font-weight: 800; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 1px;">DIGITAL ACCESS KEY</h3>
    //             <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
    //                 <tr>
    //                     <td align="center">
    //                         <div style="background-color: #F8FAFC; width: 200px; height: 200px; border-radius: 20px; border: 2px dashed #CBD5E1; margin-bottom: 20px; display: flex; align-items: center; justify-content: center;">
    //                              <span style="color: #94A3B8; font-size: 12px; font-weight: 600; text-align: center;">QR CODE READY</span>
    //                         </div>
    //                     </td>
    //                 </tr>
    //             </table>
    //             <p style="margin: 0; font-size: 14px; color: #64748B; font-weight: 600;">Scan this at the entrance for instant check-in</p>
    //         </div>
    //     `;
    // }

    const mailOptions = {
        from: `"Digital Nexus AI" <${SMTP_CONFIG.auth.user}>`,
        to,
        subject,
        text: `Invitation: ${eventName}. Access your registration portal: ${registrationUrl}`,
        headers: {
            'X-Priority': '1',
            'X-Mailer': 'DigitalNexusAI-Mailer',
            'X-Category': 'transactional',
            'Precedence': 'bulk',
            'List-Unsubscribe': `<${registrationUrl}>`,
        },
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
                <title>You're Invited</title>
            <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);">
                    
                    <!-- Orange Header Section -->
                    <div style="background-color: #FFEDD5; padding: 50px 20px; text-align: center;">
                        <h1 style="color: #000000; margin: 0; font-size: 32px; font-weight: 800; line-height: 1.2; letter-spacing: -0.5px;">
                            <span style="font-size: 38px; vertical-align: middle;">✨</span> You're on<br>the Guest List!
                        </h1>
                    </div>

                    <div style="padding: 40px 30px;">
                        <h2 style="margin-top: 0; font-size: 22px; font-weight: 700; color: #1E293B; margin-bottom: 15px;">Greetings,</h2>
                        <p style="margin-bottom: 30px; font-size: 16px; color: #475569; line-height: 1.6;">
                            We are delighted to confirm your invitation to <strong>${eventName}</strong>. Get ready for a seamless experience where your moments are captured with cutting-edge precision.
                        </p>
                        
                        <!-- Invitation Overview Card -->
                        <div style="background-color: #FFF7ED; padding: 25px; border-radius: 16px; border-left: 6px solid #F97316; margin-bottom: 30px;">
                            <h3 style="margin-top: 0; color: #1E293B; font-size: 16px; font-weight: 800; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 1px;">INVITATION OVERVIEW</h3>
                            <div style="font-size: 15px; color: #334155; line-height: 1.8;">
                                <div><strong>Status:</strong> Priority Access</div>
                                <div><strong>Role:</strong> Honored Guest</div>
                                <div><strong>Date Issued:</strong> ${new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</div>
                            </div>
                        </div>

                        <!-- Benefits Section -->
                        <div style="background-color: #FFF7ED; padding: 25px; border-radius: 16px; border-left: 6px solid #F97316; margin-bottom: 30px;">
                            <h3 style="margin-top: 0; color: #1E293B; font-size: 16px; font-weight: 800; margin-bottom: 15px;">What to expect?</h3>
                            <ul style="margin: 0; padding-left: 20px; color: #334155; font-size: 15px; line-height: 1.8;">
                                <li style="margin-bottom: 8px;"><strong>Instant Recognition:</strong> Our AI will identify you across all event captures.</li>
                                <li style="margin-bottom: 8px;"><strong>Private Gallery:</strong> Access your personalized photo stream in real-time.</li>
                                <li style="margin-bottom: 8px;"><strong>Secure Entry:</strong> Skip the long lines with your digital access key.</li>
                                <li><strong>Full Privacy:</strong> You maintain complete control over your biometric data.</li>
                            </ul>
                        </div>

                        // <!-- QR Code Section -->
                        
                        <!-- Call to Action -->
                        <div style="text-align: center; margin-top: 40px; margin-bottom: 40px;">
                            <p style="margin-bottom: 25px; font-size: 15px; color: #64748B; font-weight: 500;">
                                Please complete your registration via the secure link below:
                            </p>
                            <a href="${registrationUrl}" style="background-color: #F97316; color: #ffffff !important; padding: 16px 45px; text-decoration: none; border-radius: 100px; font-weight: 700; font-size: 16px; display: inline-block; box-shadow: 0 10px 20px rgba(249, 115, 22, 0.25);">
                                Secure My Access
                            </a>
                        </div>
                    </div>

                    <!-- Footer Section -->
                    <div style="background-color: #FFEDD5; padding: 50px 20px; text-align: center;">
                        <p style="margin: 0 0 15px; font-size: 16px; color: #000000; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">EVENT MANAGEMENT COMPANY</p>
                        <p style="margin: 0; font-size: 13px; color: #000000; font-weight: 400; opacity: 0.8; line-height: 1.5;">
                            &copy; ${new Date().getFullYear()} Event Management Company. Professional intelligence for professional events.
                        </p>
                    </div>
                </div>
            </body>
            </html>
        `,
        // attachments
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
    console.error('Usage: node invitation_service.js <to_emails_csv> <subject> <event_name> <registration_url> [qr_code_path]');
    process.exit(1);
}

const [toCsv, subject, eventName, registrationUrl, qrCodePath] = args;
const emailList = toCsv.split(',').map(e => e.trim()).filter(e => e);

(async () => {
    let successCount = 0;
    for (const email of emailList) {
        console.log(`Sending to ${email}...`);
        const success = await sendInvitation(email, subject, eventName, registrationUrl, qrCodePath);
        if (success) successCount++;
    }
    process.exit(successCount > 0 ? 0 : 1);
})();
