const { default: rateLimit } = require("express-rate-limit");


module.exports = {

    generalLimiter: rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 100,
        message: 'Too many requests from this IP, please try again later.',
        standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
        // The chatbot makes 2 requests per message (language + chat) and its
        // chat endpoint hits the AI service — give it its own limiter below
        // so it doesn't exhaust the budget shared by all other API routes.
        skip: (req) => req.path.startsWith('/chatbot') || req.originalUrl.startsWith('/api/chatbot'),

    }),

    // chatbot (language detection + AI chat)
    chatbotLimiter: rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 300, // 2 requests per message -> ~150 messages per window
        message: 'Too many chatbot requests, please try again later.',
        standardHeaders: true,
    }),

    //auth 
    authLimiter: rateLimit({
        windowMs: 1 * 60 * 1000, // 15 minutes
        max: 115, // Limit each IP to 5 requests per windowMs
        message: 'Too many authentication attempts, please try again after 15 minutes.',
        skipSuccessfulRequests: true, // Don't count successful requests
    }),

    // payment
    paymentLimiter:rateLimit({
        windowMs:15*60*1000,
        max:10,
        message:'Too many payment requests, please try again later.'
    }),

    // admin

    adminLimiter:rateLimit({
        windowMs:15*60*1000,
        max:200,
        message: 'Too many admin requests, please try again later.',
    }),
}