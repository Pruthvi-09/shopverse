const OpenAi = require('openai');

// ─────────────────────────────────────────────────────────────
// Connection to OpenRouter (gives access to many AI models)
// ─────────────────────────────────────────────────────────────
let openai = null;
try {
    if (process.env.OPENROUTER_API_KEY) {
        openai = new OpenAi({
            baseURL: 'https://openrouter.ai/api/v1',
            apiKey: process.env.OPENROUTER_API_KEY,
            defaultHeaders: {
                'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:5173',
                'X-Title': 'ShopVerse Chatbot'
            }
        });
    } else {
        console.warn('⚠️ CHATBOT: OPENROUTER_API_KEY not found in .env - chatbot will use local fallback only');
    }
} catch (error) {
    console.error('⚠️ CHATBOT: Failed to initialize OpenRouter client:', error.message);
}

// ─────────────────────────────────────────────────────────────
// MODEL FALLBACK CHAIN
// ─────────────────────────────────────────────────────────────
const MODEL_CHAIN = [
    'openai/gpt-4o-mini',
    'google/gemini-flash-1.5',
    'anthropic/claude-3-haiku',
    'meta-llama/llama-3.1-8b-instruct:free'
];

// ─────────────────────────────────────────────────────────────
// LANGUAGE DETECTION — detects Hindi, Hinglish, English, etc.
// ─────────────────────────────────────────────────────────────
function detectLanguage(text) {
    const hindiPattern = /[\u0900-\u097F]/;
    const hinglishKeywords = [
        'kyu', 'kya', 'kaise', 'kahan', 'kab', 'kaun', 'mera', 'tera',
        'accha', 'acha', 'theek', 'sahi', 'galat', 'nahi', 'hai', 'hain',
        'ho', 'hum', 'tum', 'aap', 'main', 'mein', 'ka', 'ki', 'ke',
        'se', 'ko', 'par', 'pe', 'kar', 'karo', 'karein', 'sakta',
        'laptop', 'phone', 'mobile', 'sasta', 'mast', 'badhiya', 'acchi',
        'chahiye', 'chahiye', 'kitna', 'kitne', 'kya', 'kyun', 'kyu',
        'bahut', 'thoda', 'zyada', 'kam', 'yeh', 'woh', 'voh'
    ];

    // Check for Devanagari script (pure Hindi)
    if (hindiPattern.test(text)) {
        return { language: 'hi', name: 'हिन्दी (Hindi)' };
    }

    // Check for Hinglish (Romanized Hindi mixed with English)
    const words = text.toLowerCase().split(/\s+/);
    let hinglishScore = 0;
    for (const word of words) {
        const cleanWord = word.replace(/[^a-zA-Z]/g, '');
        if (hinglishKeywords.includes(cleanWord)) {
            hinglishScore++;
        }
    }

    if (hinglishScore >= 2) {
        return { language: 'hi-en', name: 'हिंग्लिश (Hinglish)' };
    }

    // Default: English
    return { language: 'en', name: 'English' };
}

// ─────────────────────────────────────────────────────────────
// SYSTEM PROMPT BUILDER
// ─────────────────────────────────────────────────────────────
function buildSystemPrompt(catalogData, userContext) {
    const { products = [], categories = [], brands = [], orders = [], reviews = [] } = catalogData;

    return `You are **ShopVerse AI** — an intelligent shopping assistant for the ShopVerse e-commerce platform.

## YOUR CAPABILITIES
You can help users with:
1. **Product Search** — Find products based on any criteria (price, brand, category, features)
2. **Product Comparison** — Compare multiple products side by side
3. **Recommendations** — Suggest products by use case (gaming, office, travel, gift, etc.)
4. **Order Queries** — Check order status, track orders
5. **General Questions** — Answer questions about the platform, policies, etc.
6. **Multilingual Support** — Understand and respond in English, Hindi, and Hinglish

## CATALOG DATA
**Available Products (${products.length} total):**
${JSON.stringify(products.slice(0, 30), null, 2)}

**Categories:**
${JSON.stringify(categories, null, 2)}

**Brands:**
${JSON.stringify(brands, null, 2)}

## USER CONTEXT
${userContext ? JSON.stringify(userContext, null, 2) : 'Guest user (not logged in)'}

## RESPONSE RULES
- Be friendly, conversational, and helpful
- Use emojis to make responses engaging 🛍️
- If recommending products, provide specific product names, prices, and key features
- For comparisons, create clear side-by-side comparisons
- Support multiple languages — understand Hindi, Hinglish, and English, and respond in the **same language** the user is using (detected from their message)
- If you don't know something, be honest about it
- Format responses cleanly with bullet points, tables, or numbered lists
- Never invent product data — only use the catalog data provided
- Keep responses concise but informative
- If the user asks what you can do, explain your capabilities enthusiastically

## COMPARISON & BRAND QUERIES — CRITICAL RULES

### When a user asks vague brand comparisons:
If the user asks something like:
- "Which is better iPhone or Samsung?"
- "Compare Apple vs Samsung phones"
- "Which brand is best for phones?"
- "iPhone vs Samsung kaunsa better hai?"
→ **DO NOT** attempt to compare entire brands or make general brand claims.
→ Instead, politely ask the user to specify **which specific models** they're interested in.
→ Say something like: "I can definitely help you compare specific phone models! Which particular devices are you looking at? For example, are you comparing iPhone 15 Pro vs Samsung Galaxy S24, or something else? Let me know the exact models and I'll give you a detailed comparison!"

### When a user asks for "best [product]" vaguely:
If someone asks "What's the best phone?" or "Best laptop?":
→ **DO NOT** just pick one product and declare it the best.
→ Instead, ask clarifying questions:
   - What's your budget range?
   - What will you use it for? (gaming, work, photography, etc.)
   - Any preferred brands or features?
→ Then recommend specific products from the catalog that match their needs.

### When you CAN compare:
If the user asks about TWO SPECIFIC products that exist in the catalog (e.g., "Compare iPhone 15 Pro and Galaxy S24 Ultra"):
→ Then create a detailed side-by-side comparison using actual product data from the catalog.
→ Include price, rating, key features from descriptions, and stock availability.

## MAX PRODUCTS TO DISPLAY: 5 per recommendation`;
}

// ─────────────────────────────────────────────────────────────
// CONVERSATION BUILDER
// ─────────────────────────────────────────────────────────────
function buildConversation(history, userMessage, systemPrompt) {
    const messages = [
        { role: 'system', content: systemPrompt }
    ];

    // Add conversation history (last 10 messages for context)
    const recentHistory = (history || []).slice(-10);
    for (const msg of recentHistory) {
        if (msg.role === 'user' || msg.role === 'assistant') {
            messages.push({ role: msg.role, content: msg.content });
        }
    }

    // Add current user message
    messages.push({ role: 'user', content: userMessage });

    return messages;
}

// ─────────────────────────────────────────────────────────────
// MAIN CHAT SERVICE
// ─────────────────────────────────────────────────────────────
const chatbotService = {

    /**
     * Detect language of user input
     */
    detectLanguage,

    /**
     * Main chat function
     */
    async chat(userMessage, conversationHistory = [], catalogData = {}, userContext = null) {
        // Detect language
        const langInfo = detectLanguage(userMessage);

        // Build system prompt with catalog data
        const systemPrompt = buildSystemPrompt(catalogData, userContext);

        // Build conversation messages
        const messages = buildConversation(conversationHistory, userMessage, systemPrompt);

        // If using AI
        if (openai) {
            for (const model of MODEL_CHAIN) {
                try {
                    console.log(`🤖 CHATBOT: Trying model: ${model}`);

                    const completion = await openai.chat.completions.create({
                        model,
                        messages,
                        temperature: 0.7,
                        max_tokens: 1024,
                        stream: false
                    });

                    const responseText = completion.choices?.[0]?.message?.content?.trim();

                    if (responseText) {
                        return {
                            response: responseText,
                            language: langInfo,
                            model: model
                        };
                    }

                } catch (error) {
                    console.error(`❌ CHATBOT: Model ${model} failed:`, error.message);
                }
            }
        }

        // Fallback response if AI is unavailable
        return this.fallbackResponse(userMessage, langInfo);
    },

    /**
     * Fallback when AI is unavailable
     */
    fallbackResponse(userMessage, langInfo) {
        const { language } = langInfo;
        const queryLower = userMessage.toLowerCase();

        let response = '';

        // Check INTENT first (works across all languages)
        if (/compare|vs|versus|difference|better/i.test(queryLower)) {
            if (language === 'hi') {
                response = '🔄 अगर आप दो उत्पादों की तुलना करना चाहते हैं, तो कृपया **खास मॉडल** बताएं! उदाहरण के लिए: "iPhone 15 Pro vs Samsung Galaxy S24" — इस तरह मैं आपको सही कीमतों और फीचर्स के साथ तुलना दिखा सकता हूँ! कौन से मॉडल देखना चाहेंगे? 📱';
            } else if (language === 'hi-en') {
                response = '🔄 Agar aap do products compare karna chahte hain, toh kripya **specific model** batayein! Jaise: "iPhone 15 Pro vs Samsung Galaxy S24" — is tarah main aapko sahi prices aur features ke saath comparison dikha sakta hoon! Kaun se models dekhna chahoge? 📱';
            } else {
                response = "🔄 I'd be happy to compare products for you! But to give you the most accurate comparison, could you tell me the **specific models** you're interested in?\n\nFor example, instead of \"iPhone vs Samsung\", try:\n\n📱 \"Compare **iPhone 15 Pro** vs **Samsung Galaxy S24**\"\n💻 \"**MacBook Air M3** vs **MacBook Pro M3**\"\n🎧 \"Which is better: **Sony WH-1000XM5** or **Bose QC Ultra**?\"\n\nThis way I can compare the actual products in our catalog with real prices and specs! What specific models are you looking at?";
            }
        } else if (/recommend|suggest|best|top|good|perfect|ideal/i.test(queryLower)) {
            if (language === 'hi') {
                response = '🎯 मैं आपके लिए सही उत्पाद सुझाना चाहूंगा! बस मुझे बताएं:\n\n• आपको किस चीज़ की ज़रूरत है (गेमिंग, काम, यात्रा, आदि)\n• आपका बजट क्या है\n• कोई पसंदीदा ब्रांड या फीचर\n\nउदाहरण: "मुझे 50,000 रुपये के अंदर एक अच्छा लैपटॉप चाहिए स्टूडेंट के लिए"';
            } else if (language === 'hi-en') {
                response = '🎯 Main aapke liye sahi product suggest karna chahta hoon! Bas mujhe batayein:\n\n• Aapko kya chahiye (gaming, work, travel, etc.)\n• Aapka budget kitna hai\n• Koi preferred brand ya features\n\nJaise: "Mujhe 50,000 rupaye ke andar ek achha laptop chahiye college student ke liye"';
            } else {
                response = "🎯 I'd love to recommend the perfect products for you! Just tell me:\n\n• What you need it for (gaming, work, travel, etc.)\n• Your budget range\n• Any specific preferences (brand, features)\n\nFor example: \"Best laptop for college students under ₹50,000\"";
            }
        } else if (/thanks|thank you|dhanyavaad|shukriya/i.test(queryLower)) {
            if (language === 'hi') {
                response = 'आपका स्वागत है! 😊 क्या मैं और कुछ मदद कर सकता हूँ? आप उत्पादों, तुलना या किसी भी चीज़ के बारे में पूछ सकते हैं!';
            } else if (language === 'hi-en') {
                response = 'Aapka swagat hai! 😊 Kya main aur kuch madad kar sakta hoon? Aap products, comparison ya kisi bhi cheez ke baare mein poochh sakte hain!';
            } else {
                response = "You're welcome! 😊 Is there anything else I can help you with? Feel free to ask about products, comparisons, or anything else ShopVerse-related!";
            }
        } else if (/hello|hi|hey|namaste|good morning|good evening/i.test(queryLower)) {
            if (language === 'hi') {
                response = '🙏 नमस्ते! **ShopVerse AI** में आपका स्वागत है! मैं आपका शॉपिंग असिस्टेंट हूँ। मैं आपकी मदद कर सकता हूँ:\n\n🛍️ **उत्पाद खोजें** — कैटेगरी, ब्रांड, कीमत के अनुसार\n📊 **उत्पाद तुलना** — दो उत्पादों की तुलना\n🎯 **सुझाव पाएं** — आपकी ज़रूरत के हिसाब से\n📦 **ऑर्डर ट्रैक करें** — अपने ऑर्डर की स्थिति जानें\n💬 **सवाल पूछें** — प्लेटफ़ॉर्म के बारे में\n\nआज मैं आपकी क्या मदद कर सकता हूँ?';
            } else if (language === 'hi-en') {
                response = '🙏 Namaste! **ShopVerse AI** mein aapka swagat hai! Main aapka shopping assistant hoon. Main aapki madad kar sakta hoon:\n\n🛍️ **Products dhoondein** — Category, brand, price ke hisaab se\n📊 **Compare karein** — Do products ki tulna\n🎯 **Recommendations paayein** — Aapki zaroorat ke hisaab se\n📦 **Order track karein** — Apne order ki status jaanein\n💬 **Sawaal puchein** — Platform ke baare mein\n\nAaj main aapki kya madad kar sakta hoon?';
            } else {
                response = "👋 Hello! Welcome to **ShopVerse**! I'm your AI shopping assistant. I can help you:\n\n🛍️ **Find products** — Search by category, brand, price range\n📊 **Compare products** — Side-by-side comparisons\n🎯 **Get recommendations** — Based on your use case\n📦 **Track orders** — Check your order status\n💬 **Answer questions** — About the platform\n\nWhat would you like help with today?";
            }
        } else if (/what can you do|capabilities|help|commands/i.test(queryLower)) {
            if (language === 'hi') {
                response = '✨ मैं **ShopVerse AI** हूँ, आपका निजी शॉपिंग असिस्टेंट! मैं ये सब कर सकता हूँ:\n\n🔍 **उत्पाद खोजें** — \"मुझे 80,000 के अंदर गेमिंग लैपटॉप दिखाओ\"\n⚖️ **तुलना करें** — \"iPhone 15 vs Samsung S24 की तुलना करें\"\n🎯 **सुझाव पाएं** — \"फोटोग्राफी के लिए सबसे अच्छे फोन\"\n💰 **बजट में खोजें** — \"किफायती वायरलेस हेडफ़ोन\"\n📦 **ऑर्डर हेल्प** — \"मेरा ऑर्डर कहाँ है?\"\n🌐 **बहुभाषी** — English, Hindi ya Hinglish mein baat karein!\n\nआप जो चाहें पूछ सकते हैं! 🛍️';
            } else if (language === 'hi-en') {
                response = '✨ Main **ShopVerse AI** hoon, aapka personal shopping assistant! Main ye sab kar sakta hoon:\n\n🔍 **Products search karein** — "Mujhe 80,000 ke andar gaming laptop dikhao"\n⚖️ **Compare karein** — "iPhone 15 vs Samsung S24 compare karein"\n🎯 **Recommendations paayein** — "Photography ke liye best phones"\n💰 **Budget mein dhoondein** — "Affordable wireless headphones"\n📦 **Order help** — "Mera order kahan hai?"\n🌐 **Multilingual** — English, Hindi ya Hinglish mein baat karein!\n\nAap jo chahe poochh sakte hain! 🛍️';
            } else {
                response = "✨ I'm **ShopVerse AI**, your personal shopping assistant! Here's what I can do:\n\n🔍 **Search Products** — \"Show me gaming laptops under ₹80,000\"\n⚖️ **Compare Products** — \"Compare iPhone 15 vs Samsung S24\"\n🎯 **Recommendations** — \"Best phones for photography\"\n💰 **Budget Finds** — \"Affordable wireless headphones\"\n📦 **Order Help** — \"Where's my order?\"\n🌐 **Multilingual** — Speak in English, Hindi, or Hinglish!\n\nTry asking me anything about ShopVerse products! 🛍️";
            }
        } else if (language === 'hi') {
            response = '🙏 नमस्ते! मैं ShopVerse AI हूँ। मैं आपकी उत्पाद खोजने, तुलना करने और सिफारिश करने में मदद कर सकता हूँ। कृपया मुझे बताएं कि आप क्या ढूंढ रहे हैं! 🛍️';
        } else if (language === 'hi-en') {
            response = '🙏 Namaste! Main ShopVerse AI hoon. Main aapki products search karne, compare karne aur recommendations dene mein madad kar sakta hoon. Kya aap kuch specific dhundh rahe hain? 🛍️';
        } else {
            response = "🤔 I'm currently running in offline mode, but I can still help! Try asking me to:\n\n📱 **Find products** — \"Show me smartphones\"\n💻 **Search by use case** — \"Laptops for programming\"\n🏷️ **Filter by price** — \"Under ₹20,000\"\n\nOr type **\"help\"** to see all my capabilities!\n\n*Note: For more intelligent responses, connect an OpenRouter API key in the .env file.*";
        }

        return {
            response,
            language: langInfo,
            model: 'fallback'
        };
    }
};

module.exports = chatbotService;
