const validator=require('validator')

// sanitize user input 
const sanitizeString=(str)=>{

    if(typeof str !== 'string') return str;

    //trim whitespaces
    str= validator.trim(str);

    // Remove all HTML tags completely
    str = str.replace(/<[^>]*>/g, '');

    // Remove JavaScript protocols
    str = str.replace(/javascript:/gi, '');
    
    // Remove event handlers
    str = str.replace(/on\w+\s*=/gi, '');

    // Remove JavaScript function calls
    str = str.replace(/\b(alert|confirm|prompt|eval|setTimeout|setInterval|Function)\s*\([^)]*\)/gi, '');
    str = str.replace(/\bconsole\.\w+\s*\([^)]*\)/gi, '');
    str = str.replace(/\bwindow\.\w+\s*\([^)]*\)/gi, '');
    str = str.replace(/\bdocument\.\w+\s*\([^)]*\)/gi, '');

    // Clean up multiple spaces
    str = str.replace(/\s+/g, ' ').trim();

     return str;
}

// recursive sanitization for nested objects

const sanitizeObject=(obj)=>{
    if (typeof obj !== 'object' || obj===null){
        return obj;
    }

    if(Array.isArray(obj)){
        return obj.map(item => sanitizeObject(item));
    }

    const sanitized={}

    for( let key in obj){
        if(obj.hasOwnProperty(key)){
            if(typeof obj[key]==='string'){
                sanitized[key]=sanitizeString(obj[key]);
            }else if (typeof obj[key]==='object'){
                sanitized[key]=sanitizeObject(obj[key]);
            }else{
                sanitized[key]=obj[key]
            }
        }
    }
return sanitized
}

// middleware to sanitize request body, query and params
// NOTE: This won't work for routes using multer (file uploads)
// For those routes, use customSanitizer in express-validator

const sanitizeInput=(req,res,next)=>{
    if(req.body){
        req.body=sanitizeObject(req.body)
    }
    if(req.params){
        req.params=sanitizeObject(req.params)
    }
    if(req.query){
        req.query=sanitizeObject(req.query)
    }
    next()
}

module.exports={sanitizeInput, sanitizeString, sanitizeObject}