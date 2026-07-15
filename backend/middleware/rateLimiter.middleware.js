const { default: rateLimit } = require("express-rate-limit");


module.exports = {

    generalLimiter: rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 100,
        message: 'Too many requests from this IP, please try again later.',
        standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers

    }),

    //auth 
    authLimiter: rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 5, // Limit each IP to 5 requests per windowMs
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