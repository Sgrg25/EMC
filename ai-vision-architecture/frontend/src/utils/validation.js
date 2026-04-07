/**
 * Robust regex for email validation.
 * @param {string} email
 * @returns {{ isValid: boolean, error?: string }}
 */
export const validateEmail = (email) => {
    if (!email) return { isValid: false, error: "Email is empty" };
    
    const trimmed = email.trim();
    if (trimmed !== email) return { isValid: false, error: "Contains leading/trailing spaces" };
    if (email.includes(' ')) return { isValid: false, error: "Contains internal spaces" };
    if (email.includes(':')) return { isValid: false, error: "Contains invalid character ':'" };
    if (!email.includes('@')) return { isValid: false, error: "Missing '@' symbol" };
    
    const parts = email.split('@');
    if (parts.length > 2) return { isValid: false, error: "Contains multiple '@' symbols" };
    if (!parts[0]) return { isValid: false, error: "Missing username before '@'" };
    if (!parts[1]) return { isValid: false, error: "Missing domain after '@'" };
    if (!parts[1].includes('.')) return { isValid: false, error: "Missing domain extension (e.g., .com)" };
    
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = re.test(String(email).toLowerCase());
    
    return {
        isValid,
        error: isValid ? null : "Invalid email format"
    };
};

/**
 * Validates a list of comma-seperated emails.
 * @param {string} emailListStr
 * @returns {{isValid: boolean, errors: {email: string, error: string}[]}}
 */
export const validateEmailList = (emailListStr) => {
    if (!emailListStr || !emailListStr.trim()) return { isValid: false, errors: [{ email: 'General', error: 'No emails provided' }] };
    
    // Check for double spaces or common delimiters the user might mistakenly use
    if (emailListStr.includes('  ')) return { isValid: false, errors: [{ email: 'List', error: 'Contains double spaces. Please use commas.' }] };
    
    const rawItems = emailListStr.split(',');
    const errors = [];
    
    rawItems.forEach(item => {
        const trimmed = item.trim();
        if (trimmed === "") return; // Skip empty items from trailing commas
        
        const result = validateEmail(trimmed);
        if (!result.isValid) {
            errors.push({ email: trimmed, error: result.error });
        }
    });
    
    return {
        isValid: errors.length === 0,
        errors
    };
};
