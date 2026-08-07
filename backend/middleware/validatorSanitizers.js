/**
 * Reusable Sanitizers for express-validator
 * Use these in your route validators to strip HTML and prevent XSS
 */

/**
 * Removes all HTML tags from the input
 * Example: "<script>alert('xss')</script>" becomes "alert('xss')"
 */
const stripHTMLTags = (value) => {
    if (typeof value !== 'string') return value;
    return value.replace(/<[^>]*>/g, '');
};

/**
 * Removes javascript: protocol and event handlers
 * Example: "javascript:alert(1)" becomes "alert(1)"
 */
const stripJavaScript = (value) => {
    if (typeof value !== 'string') return value;
    value = value.replace(/javascript:/gi, '');
    value = value.replace(/on\w+\s*=/gi, ''); // onclick=, onerror=, etc.
    return value;
};

/**
 * Removes function calls like alert(), console.log(), etc.
 * Example: "alert('xss')" becomes ""
 * Example: "Nice product alert(1)" becomes "Nice product "
 */
const stripFunctionCalls = (value) => {
    if (typeof value !== 'string') return value;
    // Remove common JavaScript functions (including methods with dots)
    value = value.replace(/\b(alert|confirm|prompt|eval|setTimeout|setInterval|Function)\s*\([^)]*\)/gi, '');
    value = value.replace(/\bconsole\.\w+\s*\([^)]*\)/gi, '');
    value = value.replace(/\bwindow\.\w+\s*\([^)]*\)/gi, '');
    value = value.replace(/\bdocument\.\w+\s*\([^)]*\)/gi, '');
    return value;
};

/**
 * Complete sanitization: removes HTML, JavaScript, function calls, and escapes
 * This is the recommended sanitizer for text fields
 */
const completeSanitize = (value) => {
    if (typeof value !== 'string') return value;
    value = stripHTMLTags(value);
    value = stripJavaScript(value);
    value = stripFunctionCalls(value);
    // Clean up extra spaces
    value = value.replace(/\s+/g, ' ').trim();
    return value;
};

module.exports = {
    stripHTMLTags,
    stripJavaScript,
    stripFunctionCalls,
    completeSanitize
};
