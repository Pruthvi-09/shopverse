const chatbotController = require('../controllers/chatbot.controller');
const { isAuth } = require('../middleware/isAuth.middleware');
const { chatbotLimiter } = require('../middleware/rateLimiter.middleware');

const chatbotRoute = require('express').Router();

// Main chat endpoint (authenticated)
chatbotRoute.post('/chat', chatbotLimiter, isAuth, chatbotController.chat);

// Language detection endpoint (public — no auth needed for local text processing)
chatbotRoute.get('/language', chatbotLimiter, chatbotController.detectLanguage);

module.exports = chatbotRoute;
