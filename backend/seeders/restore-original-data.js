/**
 * Restore Original Categories and Products
 * Run: node seeders/restore-original-data.js
 */

const db = require('../model/index');
const Category = db.category;
const Product = db.product;

// Categories data
const categories = [
    { name: 'mobile', description: 'Mobile phones and accessories', isActive: true },
    { name: "men's clothing", description: "Men's fashion and apparel", isActive: true },
    { name: "woman's clothing", description: "Women's fashion and apparel", isActive: true },
    { name: 'watches', description: 'Watches and timepieces', isActive: true },
    { name: 'Headphones', description: 'Audio equipment and headphones', isActive: true },
    { name: 'Toys', description: 'Toys and games', isActive: true },
    { name: 'fruits', description: 'Fresh fruits and produce', isActive: true },
    { name: 'gym equipment', description: 'Fitness and gym equipment', isActive: true }
];

// Products data - 3 products per category
const productsData = {
    'mobile': [
        {
            name: 'Samsung Galaxy S24 Ultra',
            description: '6.8-inch Dynamic AMOLED display, Snapdragon 8 Gen 3, 12GB RAM, 256GB storage, 200MP camera',
            price: 119999.00,
            stock: 50,
            brand: 'Samsung',
            rating: 4.5,
            isFeatured: true
        },
        {
            name: 'iPhone 15 Pro Max',
            description: '6.7-inch Super Retina XDR display, A17 Pro chip, 8GB RAM, 256GB storage, 48MP camera',
            price: 134900.00,
            stock: 30,
            brand: 'Apple',
            rating: 4.8,
            isFeatured: true
        },
        {
            name: 'OnePlus 12',
            description: '6.82-inch AMOLED display, Snapdragon 8 Gen 3, 12GB RAM, 256GB storage, 50MP camera',
            price: 64999.00,
            stock: 75,
            brand: 'OnePlus',
            rating: 4.3,
            isFeatured: false
        }
    ],
    "men's clothing": [
        {
            name: 'Polo Ralph Lauren Classic Fit Shirt',
            description: 'Premium cotton, classic fit, button-down collar, available in multiple colors',
            price: 4999.00,
            stock: 100,
            brand: 'Ralph Lauren',
            rating: 4.2,
            isFeatured: false
        },
        {
            name: 'Levi\'s 511 Slim Fit Jeans',
            description: 'Slim fit jeans, stretch denim, available in various washes',
            price: 3499.00,
            stock: 150,
            brand: 'Levi\'s',
            rating: 4.5,
            isFeatured: true
        },
        {
            name: 'Nike Dri-FIT T-Shirt',
            description: 'Moisture-wicking fabric, athletic fit, breathable material',
            price: 1299.00,
            stock: 200,
            brand: 'Nike',
            rating: 4.4,
            isFeatured: false
        }
    ],
    "woman's clothing": [
        {
            name: 'Zara Floral Summer Dress',
            description: 'Lightweight floral print dress, perfect for summer, cotton blend',
            price: 2999.00,
            stock: 80,
            brand: 'Zara',
            rating: 4.3,
            isFeatured: true
        },
        {
            name: 'H&M High-Waisted Jeans',
            description: 'Trendy high-waisted fit, stretch denim, skinny leg',
            price: 1999.00,
            stock: 120,
            brand: 'H&M',
            rating: 4.1,
            isFeatured: false
        },
        {
            name: 'Forever 21 Crop Top',
            description: 'Casual crop top, various colors, soft cotton fabric',
            price: 799.00,
            stock: 150,
            brand: 'Forever 21',
            rating: 4.0,
            isFeatured: false
        }
    ],
    'watches': [
        {
            name: 'Titan Edge Ceramic Watch',
            description: 'Ultra-slim ceramic watch, sapphire crystal, water-resistant',
            price: 15999.00,
            stock: 40,
            brand: 'Titan',
            rating: 4.6,
            isFeatured: true
        },
        {
            name: 'Casio G-Shock Digital Watch',
            description: 'Shock-resistant, water-resistant 200m, digital display',
            price: 8999.00,
            stock: 60,
            brand: 'Casio',
            rating: 4.7,
            isFeatured: false
        },
        {
            name: 'Noise ColorFit Pro 4 Smartwatch',
            description: 'AMOLED display, health tracking, 7-day battery life',
            price: 3999.00,
            stock: 100,
            brand: 'Noise',
            rating: 4.2,
            isFeatured: false
        }
    ],
    'Headphones': [
        {
            name: 'Sony WH-1000XM5 Headphones',
            description: 'Premium noise-cancelling, 30-hour battery, LDAC audio',
            price: 29990.00,
            stock: 35,
            brand: 'Sony',
            rating: 4.8,
            isFeatured: true
        },
        {
            name: 'boAt Rockerz 450 Bluetooth Headphones',
            description: 'Wireless over-ear headphones, 15-hour playback, deep bass',
            price: 1499.00,
            stock: 150,
            brand: 'boAt',
            rating: 4.1,
            isFeatured: false
        },
        {
            name: 'JBL Tune 510BT Wireless Headphones',
            description: 'Lightweight, 40-hour battery, pure bass sound',
            price: 2999.00,
            stock: 100,
            brand: 'JBL',
            rating: 4.3,
            isFeatured: false
        }
    ],
    'Toys': [
        {
            name: 'LEGO City Space Shuttle',
            description: '273 pieces, ages 5+, includes astronaut minifigures',
            price: 2499.00,
            stock: 80,
            brand: 'LEGO',
            rating: 4.7,
            isFeatured: true
        },
        {
            name: 'Hot Wheels 20 Car Gift Pack',
            description: '20 die-cast cars, assorted models, collector quality',
            price: 1999.00,
            stock: 120,
            brand: 'Hot Wheels',
            rating: 4.5,
            isFeatured: false
        },
        {
            name: 'Barbie Dreamhouse Playset',
            description: '3 floors, 8 rooms, includes furniture and accessories',
            price: 8999.00,
            stock: 40,
            brand: 'Barbie',
            rating: 4.6,
            isFeatured: false
        }
    ],
    'fruits': [
        {
            name: 'Fresh Red Apples (1kg)',
            description: 'Premium quality red apples, sweet and crunchy, farm fresh',
            price: 150.00,
            stock: 500,
            brand: 'Fresh Farm',
            rating: 4.4,
            isFeatured: false
        },
        {
            name: 'Organic Bananas (1 dozen)',
            description: 'Naturally ripened organic bananas, rich in potassium',
            price: 60.00,
            stock: 400,
            brand: 'Organic Valley',
            rating: 4.3,
            isFeatured: false
        },
        {
            name: 'Alphonso Mangoes (1kg)',
            description: 'Premium Alphonso mangoes, sweet and juicy, seasonal',
            price: 350.00,
            stock: 200,
            brand: 'Ratnagiri Farms',
            rating: 4.8,
            isFeatured: true
        }
    ],
    'gym equipment': [
        {
            name: 'Adjustable Dumbbell Set (2-24kg)',
            description: 'Space-saving adjustable dumbbells, includes stand',
            price: 12999.00,
            stock: 50,
            brand: 'PowerMax',
            rating: 4.5,
            isFeatured: true
        },
        {
            name: 'Yoga Mat with Carry Bag',
            description: 'Non-slip, eco-friendly, 6mm thick, lightweight',
            price: 799.00,
            stock: 200,
            brand: 'FitPro',
            rating: 4.2,
            isFeatured: false
        },
        {
            name: 'Resistance Bands Set (5 pieces)',
            description: 'Different resistance levels, portable, includes door anchor',
            price: 599.00,
            stock: 150,
            brand: 'FitBeast',
            rating: 4.3,
            isFeatured: false
        }
    ]
};

async function seedData() {
    try {
        console.log('🌱 Starting data restoration...\n');

        await db.sequelize.authenticate();
        console.log('✅ Database connected\n');

        // Step 1: Seed Categories
        console.log('📂 Seeding categories...');
        const createdCategories = {};

        for (const categoryData of categories) {
            const [category, created] = await Category.findOrCreate({
                where: { name: categoryData.name },
                defaults: categoryData
            });
            createdCategories[categoryData.name] = category;
            console.log(`   ${created ? '✅ Created' : '⚠️  Exists'}: ${category.name} (ID: ${category.id})`);
        }

        console.log(`\n✅ ${categories.length} categories processed\n`);

        // Step 2: Seed Products
        console.log('📦 Seeding products...\n');
        let totalProducts = 0;

        for (const [categoryName, products] of Object.entries(productsData)) {
            const category = createdCategories[categoryName];
            
            if (!category) {
                console.log(`⚠️  Category "${categoryName}" not found, skipping products`);
                continue;
            }

            console.log(`   Category: ${categoryName} (ID: ${category.id})`);

            for (const productData of products) {
                const product = await Product.create({
                    ...productData,
                    categoryId: category.id,
                    images: JSON.stringify([]), // Empty images array
                    brandLogo: null
                });
                totalProducts++;
                console.log(`      ✅ ${product.name} - ₹${product.price}`);
            }
            console.log('');
        }

        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        console.log('✅ Data restoration complete!\n');
        console.log(`📊 Summary:`);
        console.log(`   Categories: ${categories.length}`);
        console.log(`   Products: ${totalProducts}\n`);

        // Show category breakdown
        console.log('📋 Products per category:');
        for (const [categoryName, products] of Object.entries(productsData)) {
            console.log(`   ${categoryName}: ${products.length} products`);
        }

        console.log('\n🎉 All done!\n');

    } catch (error) {
        console.error('\n❌ Error:', error);
        throw error;
    }
}

async function run() {
    try {
        await seedData();
        process.exit(0);
    } catch (error) {
        console.error('Fatal error:', error);
        process.exit(1);
    }
}

run();
