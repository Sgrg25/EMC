/**
 * Robust regex for email validation.
 * @param {string} email
 * @returns {boolean}
 */
export const validateEmail = (email) => {
    if (!email) return false;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
};

/**
 * Validates a list of comma-seperated emails.
 * @param {string} emailListStr
 * @returns {{isValid: boolean, invalidEmails: string[]}}
 */
export const validateEmailList = (emailListStr) => {
    if (!emailListStr || !emailListStr.trim()) return { isValid: false, invalidEmails: [] };
    
    const emails = emailListStr.split(',').map(e => e.trim()).filter(e => e !== "");
    const invalidEmails = emails.filter(e => !validateEmail(e));
    
    return {
        isValid: invalidEmails.length === 0,
        invalidEmails
    };
};
