/**
 * Check products in database
 */

const db = require('./model/index');

async function checkProducts() {
    console.log('🔍 Checking products in database...\n');

    try {
        await db.sequelize.sync();
        
        const products = await db.product.findAll({
            attributes: ['id', 'name', 'brand', 'description']
        });

        console.log(`Found ${products.length} products:\n`);

        products.forEach((product, index) => {
            console.log(`Product ${index + 1}:`);
            console.log(`  ID: ${product.id}`);
            console.log(`  Name: "${product.name}"`);
            console.log(`  Brand: "${product.brand}"`);
            console.log(`  Has <script> in name: ${product.name?.includes('<script>')}`);
            console.log(`  Has <script> in brand: ${product.brand?.includes('<script>')}`);
            console.log('---');
        });

        process.exit(0);

    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

checkProducts();
