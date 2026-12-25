# 🛍️ ShopVerse - Premium Smart E-Commerce Platform

<div align="center">

![ShopVerse Banner](https://img.shields.io/badge/ShopVerse-Premium%20E--Commerce-blue?style=for-the-badge)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19.2-blue?style=for-the-badge&logo=react)](https://reactjs.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0+-orange?style=for-the-badge&logo=mysql)](https://www.mysql.com/)

**A modern, full-stack e-commerce platform featuring an AI-powered multilingual shopping assistant, secure payment integration, and enterprise-grade security.**

[Features](#-features) • [Tech Stack](#-tech-stack) • [Installation](#-installation) • [API Documentation](#-api-documentation) 

</div>

---

## 📖 Overview

**ShopVerse** is a comprehensive e-commerce solution built with modern web technologies. It features an intelligent AI shopping assistant that understands English, Hindi, and Hinglish, making online shopping accessible to a wider audience. The platform includes complete shopping functionality, admin management, payment processing, and a loyalty rewards system.

### 🎯 Why ShopVerse?

- **🤖 AI-Powered Shopping**: Intelligent chatbot helps users find products, compare items, and get personalized recommendations
- **🌐 Multilingual Support**: Seamlessly handles English, Hindi (हिन्दी), and Hinglish conversations
- **🔒 Enterprise Security**: Rate limiting, XSS protection, input sanitization, and JWT authentication
- **💳 Multiple Payment Options**: Integrated with Razorpay and Stripe for secure transactions
- **🏆 Loyalty Rewards**: Earn and redeem points on every purchase
- **📊 Powerful Admin Panel**: Complete control over products, orders, users, and analytics

---

## ✨ Features

### 🛒 Customer Features

- **🔍 Smart Product Search**
  - AI-powered natural language search
  - Filter by category, brand, price range
  - Featured products and brand showcase

- **🤖 AI Shopping Assistant**
  - Multilingual chatbot (English/Hindi/Hinglish)
  - Product recommendations based on use case
  - Side-by-side product comparisons
  - Budget-based suggestions
  - Order tracking assistance

- **🛍️ Complete Shopping Experience**
  - Shopping cart with real-time updates
  - Wishlist management
  - Multiple address management
  - Order history and tracking
  - Order status updates (Pending → Confirmed → Shipped → Delivered)

- **⭐ Advanced Review System**
  - 5-star rating system
  - Image uploads in reviews
  - Verified purchase badges
  - Helpful vote count

- **🏆 Loyalty Points Program**
  - Earn points on every purchase
  - Redeem points for discounts
  - Points transaction history
  - Balance tracking

- **💳 Secure Payment Integration**
  - Razorpay integration (UPI, Cards, Wallets)
  - Stripe integration
  - Cash on Delivery (COD)
  - Payment verification and receipts

### 👨‍💼 Admin Features

- **📊 Analytics Dashboard**
  - Total revenue and sales tracking
  - Order statistics and trends
  - User growth metrics
  - Product performance insights

- **📦 Product Management**
  - Create, update, delete products
  - Multiple image uploads per product
  - Stock management
  - Brand logo management
  - Featured products toggle

- **📋 Order Management**
  - View all orders with filters
  - Update order status
  - Track shipments
  - Manage cancellations and returns
  - Payment status tracking

- **👥 User Management**
  - View all registered users
  - User role management (Admin/User)
  - User activity tracking
  - Loyalty points overview

- **🏷️ Category Management**
  - Create and manage product categories
  - Category activation/deactivation
  - Category descriptions and images

- **⭐ Review Moderation**
  - View all product reviews
  - Delete inappropriate reviews
  - Monitor ratings and feedback

### 🔒 Security Features

- **Authentication & Authorization**
  - JWT token-based authentication
  - Role-based access control (Admin/User)
  - Secure password hashing with bcrypt
  - HTTP-only cookies for session management

- **API Security**
  - Rate limiting on all endpoints
  - Input sanitization middleware
  - XSS attack prevention
  - SQL injection protection via Sequelize ORM
  - CORS configuration

- **Data Protection**
  - Validation on all user inputs
  - File upload restrictions
  - Secure payment processing

---

## 🛠️ Tech Stack

### **Frontend**

| Technology | Purpose | Version |
|-----------|---------|---------|
| **React** | UI Library | 19.2.7 |
| **Vite** | Build Tool & Dev Server | 8.1.1 |
| **React Router DOM** | Client-side Routing | 7.18.1 |
| **Framer Motion** | Animations | 13.0.0 |
| **Axios** | HTTP Client | 1.18.1 |
| **Lucide React** | Icon Library | 1.24.0 |

### **Backend**

| Technology | Purpose | Version |
|-----------|---------|---------|
| **Node.js** | Runtime Environment | 18+ |
| **Express.js** | Web Framework | 4.16.1 |
| **MySQL** | Database | 8.0+ |
| **Sequelize** | ORM | 6.37.8 |
| **JWT** | Authentication | 9.0.3 |
| **Bcrypt** | Password Hashing | 6.0.0 |
| **Multer** | File Uploads | 2.2.0 |
| **Express Validator** | Input Validation | 7.3.2 |

### **Payment Integration**

- **Razorpay** (2.9.6) - Indian payment gateway
- **Stripe** (22.3.0) - International payment gateway

### **AI Integration**

- **OpenRouter API** - Multi-model AI access (GPT-4, Gemini, Claude, Llama)
- **Google Gemini** (@google/generative-ai 0.24.1)
- **OpenAI** (6.46.0)

### **Security & Performance**

- **Express Rate Limit** (8.5.2) - API rate limiting
- **CORS** (2.8.6) - Cross-origin resource sharing
- **Morgan** (1.9.1) - HTTP request logger
- **Nodemailer** (9.0.1) - Email notifications
- **Cookie Parser** (1.4.4) - Cookie handling

---

## 📂 Project Structure

```
ShopVerse_enhancement/
│
├── backend/
│   ├── association/          # Database model associations
│   ├── controllers/          # Route handlers and business logic
│   │   ├── auth.controllers.js
│   │   ├── product.controller.js
│   │   ├── chatbot.controller.js
│   │   ├── cart.controller.js
│   │   ├── order.controller.js
│   │   ├── payment.controllers.js
│   │   ├── adminDashboard.controllers.js
│   │   └── ...
│   ├── middleware/           # Custom middleware
│   │   ├── isAuth.middleware.js
│   │   ├── isAdmin.middleware.js
│   │   ├── rateLimiter.middleware.js
│   │   ├── sanitize.middleware.js
│   │   └── multer.middleware.js
│   ├── model/                # Sequelize models
│   │   ├── user.model.js
│   │   ├── product.model.js
│   │   ├── orders.model.js
│   │   ├── cart.model.js
│   │   ├── reviews.model.js
│   │   ├── pointsTransaction.model.js
│   │   └── ...
│   ├── routes/               # API routes
│   │   ├── auth.routes.js
│   │   ├── product.routes.js
│   │   ├── chatbot.routes.js
│   │   ├── cart.routes.js
│   │   ├── order.routes.js
│   │   ├── payment.routes.js
│   │   ├── adminDashboard.routes.js
│   │   └── ...
│   ├── util/                 # Utility functions
│   │   └── chatbot.service.js
│   ├── public/               # Static files
│   │   └── uploads/          # User uploaded files
│   ├── app.js                # Express app configuration
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── public/               # Static assets
│   ├── src/
│   │   ├── assets/           # Images and media
│   │   ├── components/       # Reusable React components
│   │   │   ├── Navbar.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── ChatBot.jsx
│   │   │   ├── AdminLayout.jsx
│   │   │   └── AuthModal.jsx
│   │   ├── context/          # React Context API
│   │   │   ├── AuthContext.jsx
│   │   │   └── CartContext.jsx
│   │   ├── pages/            # Page components
│   │   │   ├── Home.jsx
│   │   │   ├── ProductDetail.jsx
│   │   │   ├── Cart.jsx
│   │   │   ├── Checkout.jsx
│   │   │   ├── Orders.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── admin/        # Admin pages
│   │   │       ├── AdminDashboard.jsx
│   │   │       ├── AdminProducts.jsx
│   │   │       ├── AdminOrders.jsx
│   │   │       ├── AdminUsers.jsx
│   │   │       └── ...
│   │   ├── utils/            # Utility functions
│   │   │   ├── api.js
│   │   │   └── currency.js
│   │   ├── App.jsx           # Main app component
│   │   ├── main.jsx          # Entry point
│   │   └── index.css         # Global styles
│   ├── package.json
│   ├── vite.config.js
│   └── .env
│
├── .gitignore
└── README.md
```

---

## 🚀 Installation

### Prerequisites

- **Node.js** (v18 or higher)
- **MySQL** (v8.0 or higher)
- **npm** or **yarn**
- **Git**

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ShopVerse_enhancement.git
cd ShopVerse_enhancement
```

### Step 2: Database Setup

1. **Create MySQL Database:**

```sql
CREATE DATABASE shopverse;
```

2. **Update Database Credentials:**

Edit `backend/model/index.js` with your MySQL credentials:

```javascript
const sequelize = new Sequelize('shopverse', 'YOUR_USERNAME', 'YOUR_PASSWORD', {
    host: 'localhost',
    dialect: 'mysql'
});
```

### Step 3: Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
# Copy and configure the following variables
```

**Backend `.env` Configuration:**

```env
# JWT Secret
JWT_SECRET=your_jwt_secret_key_here

# Payment Gateway Keys
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_SECRET_KEY=your_razorpay_secret_key

# AI API Keys (Choose at least one)
OPENROUTER_API_KEY=your_openrouter_api_key
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key (optional)
TOGETHER_API_KEY=your_together_api_key (optional)
COHERE_API_KEY=your_cohere_api_key (optional)

# Frontend URLs
FRONTEND_URL=http://localhost:5173
DASHBOARD_URL=http://localhost:5173
```

**Start Backend Server:**

```bash
# Development mode with nodemon
npm run dev

# Production mode
npm start
```

The backend server will start on `http://localhost:3000`

### Step 4: Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Create .env file
```

**Frontend `.env` Configuration:**

```env
VITE_API_URL=http://localhost:3000
```

**Start Frontend Development Server:**

```bash
npm run dev
```

The frontend will start on `http://localhost:5173`

### Step 5: Create Admin Account (Optional)

You can create an admin account through the signup API or modify an existing user in the database:

```sql
UPDATE user SET role = 'admin' WHERE email = 'your@email.com';
```

---

## 🔑 Environment Variables

### Backend Environment Variables

| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| `JWT_SECRET` | Secret key for JWT token generation | ✅ Yes | `your_secret_key_123` |
| `RAZORPAY_KEY_ID` | Razorpay API Key ID | ✅ Yes | `rzp_test_xxxxx` |
| `RAZORPAY_SECRET_KEY` | Razorpay Secret Key | ✅ Yes | `xxxxx` |
| `OPENROUTER_API_KEY` | OpenRouter API Key for AI | ⚠️ Recommended | `sk-or-v1-xxxxx` |
| `GEMINI_API_KEY` | Google Gemini API Key | ⚠️ Recommended | `AIzaSyxxxxxx` |
| `GROQ_API_KEY` | Groq AI API Key | ❌ Optional | `gsk_xxxxx` |
| `TOGETHER_API_KEY` | Together AI API Key | ❌ Optional | `xxxxx` |
| `COHERE_API_KEY` | Cohere AI API Key | ❌ Optional | `xxxxx` |
| `FRONTEND_URL` | Frontend application URL | ✅ Yes | `http://localhost:5173` |
| `DASHBOARD_URL` | Admin dashboard URL | ✅ Yes | `http://localhost:5173` |

### Frontend Environment Variables

| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| `VITE_API_URL` | Backend API base URL | ✅ Yes | `http://localhost:3000` |

### How to Get API Keys

#### Razorpay (Payment Gateway)
1. Sign up at [razorpay.com](https://razorpay.com/)
2. Navigate to Settings → API Keys
3. Generate Test/Live keys

#### OpenRouter (AI Models)
1. Sign up at [openrouter.ai](https://openrouter.ai/)
2. Navigate to Keys section
3. Create a new API key
4. Add credits to your account

#### Google Gemini (AI)
1. Visit [makersuite.google.com/app/apikey](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Enable Gemini API in your Google Cloud Console

---

## 📡 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/signup` | Register new user | ❌ |
| POST | `/auth/signin` | User login | ❌ |
| POST | `/auth/signout` | User logout | ❌ |
| GET | `/auth/check-admin` | Check if admin exists | ❌ |

### Product Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/product/getAllProduct` | Get all products with filters | ❌ |
| GET | `/product/findbyid/:id` | Get product by ID | ❌ |
| GET | `/product/get-featured-products` | Get featured products | ❌ |
| GET | `/product/get-brands` | Get all brands | ❌ |
| GET | `/product/ai-search?q=query` | AI-powered product search | ❌ |
| POST | `/product/create-product` | Create new product | ✅ Admin |
| POST | `/product/update-product/:id` | Update product | ✅ Admin |
| DELETE | `/product/delete-product/:id` | Delete product | ✅ Admin |
| PATCH | `/product/update-stock/:id` | Update stock | ✅ Admin |

### Cart Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/cart/get-cart` | Get user's cart | ✅ User |
| POST | `/cart/add-to-cart` | Add item to cart | ✅ User |
| PUT | `/cart/update-cart-item/:id` | Update cart item quantity | ✅ User |
| DELETE | `/cart/remove-cart-item/:id` | Remove item from cart | ✅ User |
| DELETE | `/cart/clear-cart` | Clear entire cart | ✅ User |

### Wishlist Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/wishlist/get-wishlist` | Get user's wishlist | ✅ User |
| POST | `/wishlist/add-to-wishlist` | Add product to wishlist | ✅ User |
| DELETE | `/wishlist/remove-from-wishlist/:id` | Remove from wishlist | ✅ User |

### Order Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/order/get-orders` | Get user's orders | ✅ User |
| GET | `/order/get-order/:id` | Get order details | ✅ User |
| POST | `/order/create-order` | Create new order | ✅ User |
| PUT | `/order/cancel-order/:id` | Cancel order | ✅ User |

### Payment Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/payment/create-payment-order` | Create Razorpay order | ✅ User |
| POST | `/payment/verify-payment` | Verify payment signature | ✅ User |
| GET | `/payment/payment-details/:id` | Get payment details | ✅ User |

### Chatbot Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/chatbot/chat` | Send message to AI chatbot | ✅ User |
| GET | `/chatbot/language?text=query` | Detect text language | ❌ |

### Review Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/review/get-reviews/:productId` | Get product reviews | ❌ |
| POST | `/review/create-review` | Create product review | ✅ User |
| PUT | `/review/update-review/:id` | Update review | ✅ User |
| DELETE | `/review/delete-review/:id` | Delete review | ✅ User |

### Admin Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/admin-dashboard/stats` | Get dashboard statistics | ✅ Admin |
| GET | `/admin-order/get-all-orders` | Get all orders | ✅ Admin |
| PUT | `/admin-order/update-order-status/:id` | Update order status | ✅ Admin |
| GET | `/admin-user/get-all-users` | Get all users | ✅ Admin |
| PUT | `/admin-user/update-user-role/:id` | Update user role | ✅ Admin |
| GET | `/admin-review/get-all-reviews` | Get all reviews | ✅ Admin |
| DELETE | `/admin-review/delete-review/:id` | Delete review | ✅ Admin |

---

## 🤖 AI Chatbot Usage

The ShopVerse AI chatbot supports multiple languages and can help with:

### Example Queries (English)
```
"Show me gaming laptops under ₹80,000"
"Compare iPhone 15 Pro vs Samsung Galaxy S24"
"Best headphones for music production"
"Where is my order #ORD123456?"
"What are your return policies?"
```

### Example Queries (Hindi)
```
"मुझे 50,000 के अंदर एक अच्छा फोन दिखाओ"
"गेमिंग के लिए सबसे बढ़िया लैपटॉप कौनसा है?"
"मेरा ऑर्डर कहाँ है?"
```

### Example Queries (Hinglish)
```
"Mujhe photography ke liye best camera chahiye"
"Budget smartphone recommend karo under 20000"
"iPhone aur Samsung mein kaun better hai?"
```

### AI Model Fallback Chain

The chatbot uses OpenRouter with the following fallback order:
1. **GPT-4o Mini** (OpenAI) - Primary
2. **Gemini Flash 1.5** (Google) - Fallback 1
3. **Claude 3 Haiku** (Anthropic) - Fallback 2
4. **Llama 3.1 8B** (Meta) - Fallback 3

If no API keys are configured, it uses a local fallback with predefined responses.

---

## 📱 Features in Detail

### Loyalty Points System

- **Earn Points**: 1% of order value as loyalty points
- **Redeem Points**: 1 point = ₹1 discount
- **Track History**: View all point transactions
- **Balance Display**: Real-time points balance

### Order Status Flow

```
Pending → Confirmed → Processing → Shipped → Delivered
                            ↓
                        Cancelled
                            ↓
                        Returned
```

### Payment Flow

1. User selects items and proceeds to checkout
2. Backend creates Razorpay order
3. Frontend loads Razorpay checkout modal
4. User completes payment
5. Payment signature verification
6. Order status updated to "Confirmed"
7. Points credited to user account

### File Upload Specifications

- **Product Images**: Max 5 images per product, 10MB each
- **Brand Logos**: Max 1 logo, 5MB
- **Review Images**: Max 3 images per review, 5MB each
- **Profile Pictures**: Max 1 image, 5MB
- **Allowed Formats**: JPEG, PNG, WebP



## 🔐 Security Best Practices

This project implements several security measures:

✅ **Input Sanitization** - All user inputs are sanitized to prevent XSS attacks  
✅ **Rate Limiting** - API endpoints are rate-limited to prevent abuse  
✅ **SQL Injection Protection** - Sequelize ORM with parameterized queries  
✅ **JWT Authentication** - Secure token-based authentication  
✅ **Password Hashing** - Bcrypt with salt rounds  
✅ **CORS Configuration** - Restricted cross-origin requests  
✅ **File Upload Validation** - Type and size restrictions on uploads  
✅ **Environment Variables** - Sensitive data stored in .env files  
✅ **Role-Based Access Control** - Admin and user role separation  

---

### Planned Features
- 🔔 Email notifications for order updates
- 🔍 Advanced search filters (color, size, specifications)
- 💬 Real-time chat support
- 📊 Customer analytics dashboard
- 🎁 Coupon and discount code system
- 📦 Bulk product import via CSV
- 🌙 Dark mode support
- 📱 Progressive Web App (PWA) support
- 🔗 Social media login integration
- 🌍 Multi-currency support

---
## 🙏 Acknowledgments

- **React Team** - For the amazing frontend library
- **Express.js** - For the robust backend framework
- **OpenRouter** - For multi-model AI access
- **Razorpay** - For seamless payment integration
- **Sequelize** - For the powerful ORM
- **Framer Motion** - For smooth animations
- **All Contributors** - Thank you for your contributions!

---



## ⭐ Show Your Support

If you found this project helpful, please consider giving it a ⭐ on GitHub!

---

<div align="center">


[⬆ Back to Top](#-shopverse---premium-smart-e-commerce-platform)

</div>
