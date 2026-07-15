# ShopVerse Chatbot Training Data

## Overview
This directory contains comprehensive training data for building an AI chatbot for the ShopVerse e-commerce platform. The data covers customer service scenarios, product inquiries, order management, and technical support.

## Files Included

### 1. `chatbot-training-data.json`
**Format:** JSON  
**Use Case:** Structured training data for machine learning models

**Structure:**
- `training_data`: Array of conversation examples organized by category
- `intent_patterns`: Keyword patterns for intent classification
- `entities`: Named entities like product categories, payment methods, etc.

**Best For:**
- Custom chatbot development
- NLP model training
- Intent classification systems
- Rasa, Dialogflow, or similar platforms

### 2. `chatbot-training-data.csv`
**Format:** CSV (Comma Separated Values)  
**Use Case:** Easy import into various chatbot platforms

**Columns:**
- `intent`: Classification of user query
- `user_query`: What the customer says
- `bot_response`: How the bot should respond
- `category`: Broader category grouping

**Best For:**
- Quick upload to chatbot builders
- Spreadsheet analysis
- Database import
- Platforms like ManyChat, Chatfuel, MobileMonkey

### 3. `chatbot-faq-training.md`
**Format:** Markdown  
**Use Case:** Comprehensive FAQ reference and scenario training

**Contents:**
- Detailed Q&A for all major topics
- Real conversation scenarios
- Response templates
- Escalation guidelines
- Keyword indicators

**Best For:**
- Human agent training
- Context for LLM-based chatbots
- Knowledge base creation
- Documentation

## How to Use This Data

### For Dialogflow (Google)
1. Go to Dialogflow Console
2. Create a new agent or select existing
3. Navigate to Intents
4. Import `chatbot-training-data.csv` or manually create intents
5. Map user_query → Training Phrases
6. Map bot_response → Responses
7. Train and test the agent

### For Rasa
1. Convert JSON data to Rasa NLU format
2. Create `data/nlu.yml` with intents and examples
3. Create `data/stories.yml` for conversation flows
4. Define `domain.yml` with intents, responses, and entities
5. Train with `rasa train`
6. Test with `rasa shell`

Example conversion:
```yaml
# data/nlu.yml
nlu:
- intent: greeting
  examples: |
    - Hello
    - Hi there
    - Good morning
    
- intent: product_info
  examples: |
    - What products do you sell?
    - Do you have laptops?
```

### For Microsoft Bot Framework
1. Use Language Understanding (LUIS) or QnA Maker
2. Import CSV data into QnA Maker knowledge base
3. Create intents in LUIS using intent patterns
4. Train and publish
5. Connect to Bot Framework

### For Custom Development
```python
import json

# Load training data
with open('chatbot-training-data.json', 'r') as f:
    data = json.load(f)

# Access training examples
for category_data in data['training_data']:
    category = category_data['category']
    examples = category_data['examples']
    
    for example in examples:
        user_input = example['user']
        bot_response = example['bot']
        # Train your model with this data

# Use intent patterns for classification
intent_patterns = data['intent_patterns']
entities = data['entities']
```

### For ChatGPT / GPT-based Chatbots
1. Use the FAQ markdown as system prompt context
2. Reference JSON for structured responses
3. Create custom instructions like:

```
You are a customer service chatbot for ShopVerse, an e-commerce platform.
Use the following training data to respond accurately:

[Include relevant sections from chatbot-faq-training.md]

Always be:
- Friendly and professional
- Solution-oriented
- Empathetic to customer concerns
- Clear and concise
```

### For Chatbot Builders (No-Code Platforms)

#### ManyChat / Chatfuel
1. Import CSV into Google Sheets
2. Use platform's Google Sheets integration
3. Map columns to bot responses
4. Create flows based on intents

#### Landbot / Typeform
1. Create conversation flows manually
2. Reference CSV for response text
3. Set up conditional logic based on user input

#### IBM Watson Assistant
1. Create new skill
2. Import intents from CSV
3. Define entities
4. Create dialog flows
5. Train and deploy

## Training Data Statistics

- **Total Conversation Examples:** 100+
- **Intent Categories:** 14
- **Unique Intents:** 20+
- **Product Categories Covered:** 9
- **Response Templates:** 50+
- **Scenario Examples:** 5 detailed scenarios

## Intent Categories Covered

1. **Greeting** - Welcome messages
2. **Product Information** - Product queries, search, specifications
3. **Account Management** - Registration, login, profile updates
4. **Cart & Wishlist** - Shopping cart operations
5. **Orders & Checkout** - Order placement and management
6. **Payment** - Payment methods, billing, transactions
7. **Shipping & Delivery** - Delivery options, tracking
8. **Returns & Refunds** - Return process, refund status
9. **Promotions** - Discounts, coupons, loyalty programs
10. **Customer Support** - General support queries
11. **Technical Issues** - Website problems, bugs
12. **Privacy & Security** - Data protection, account security
13. **Product Categories** - Specific category browsing
14. **Closing** - Goodbye messages

## Customization Guide

### Adding New Intents
1. Identify the user need
2. Create 5-10 example user queries
3. Write appropriate bot response
4. Add to JSON under relevant category
5. Update CSV with new rows
6. Document in FAQ markdown

### Modifying Responses
- Keep responses conversational and friendly
- Maintain consistent tone across all responses
- Always provide actionable next steps
- Include empathy in problem-solving responses

### Entity Extraction
The JSON file includes entity definitions:
- Product categories
- Payment methods
- Order statuses
- Return reasons

Add custom entities based on your specific needs.

## Best Practices

### Do's ✅
- Keep responses concise (2-3 sentences ideal)
- Always offer next steps or options
- Use empathetic language for problems
- Provide clear instructions
- Include fallback to human agent option

### Don'ts ❌
- Don't use technical jargon
- Avoid overly long responses
- Don't make promises you can't keep
- Never be defensive or argumentative
- Don't ignore customer frustration

## Testing Your Chatbot

### Test Scenarios
1. **Happy Path:** User searches → finds product → orders → tracks
2. **Problem Path:** User has issue → bot helps → resolves or escalates
3. **Edge Cases:** Unusual requests, multiple issues, angry customers

### Test Queries
```
- "Hello"
- "I want to buy a laptop"
- "Where is my order?"
- "I want to return this product"
- "My payment failed"
- "This is terrible service!"
- "Thank you"
```

### Metrics to Track
- Intent recognition accuracy
- Response relevance
- User satisfaction (thumbs up/down)
- Conversation completion rate
- Escalation rate to human agents
- Average conversation length

## Integration with ShopVerse

### API Endpoints to Connect
```javascript
// Example integration points
const endpoints = {
  productSearch: '/api/products/search',
  orderTracking: '/api/orders/:orderId/track',
  userAuth: '/api/auth/login',
  cart: '/api/cart',
  reviews: '/api/products/:productId/reviews',
  returns: '/api/orders/:orderId/return'
};
```

### User Context to Capture
- User ID (if logged in)
- Current page/product viewing
- Cart contents
- Order history
- Previous conversations

## Updating Training Data

### Regular Updates Needed For:
- New product categories
- Policy changes
- New payment methods
- Seasonal promotions
- Common new customer queries

### Update Process:
1. Monitor customer service tickets
2. Identify new query patterns
3. Add to training data
4. Retrain bot
5. Test new responses
6. Deploy updates

## Support & Resources

### Chatbot Platforms
- **Dialogflow:** https://dialogflow.cloud.google.com/
- **Rasa:** https://rasa.com/
- **Microsoft Bot Framework:** https://dev.botframework.com/
- **IBM Watson:** https://www.ibm.com/cloud/watson-assistant/

### Learning Resources
- Natural Language Processing basics
- Intent classification techniques
- Entity extraction methods
- Conversation design patterns

## License & Usage
This training data is created specifically for ShopVerse. Modify as needed for your implementation.

## Version History
- **v1.0** (2026-07-15): Initial training data creation
  - 100+ conversation examples
  - 14 intent categories
  - CSV and JSON formats
  - Comprehensive FAQ documentation

## Contact
For questions about this training data:
- Review the FAQ documentation first
- Check example scenarios
- Consult platform-specific integration guides

---

**Ready to train your chatbot?** Start with the CSV file for quick implementation, then enhance with JSON for advanced features.
