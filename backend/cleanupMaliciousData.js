/**
 * Database Cleanup Script
 * Sanitizes existing malicious data in the database
 */

const db = require('./model/index');
const { completeSanitize } = require('./middleware/validatorSanitizers');

async function cleanDatabase() {
    console.log('🧹 Starting database cleanup...\n');

    try {
        // Clean Products
        const products = await db.product.findAll();
        let productsCleaned = 0;

        for (const product of products) {
            const cleaned = {
                name: completeSanitize(product.name),
                description: completeSanitize(product.description),
                brand: completeSanitize(product.brand)
            };

            if (cleaned.name !== product.name || 
                cleaned.description !== product.description || 
                cleaned.brand !== product.brand) {
                
                await product.update(cleaned);
                productsCleaned++;
                console.log(`✅ Cleaned product: ${product.id}`);
            }
        }

        // Clean Reviews
        const reviews = await db.reviews.findAll();
        let reviewsCleaned = 0;

        for (const review of reviews) {
            const cleaned = {
                comment: completeSanitize(review.comment)
            };

            if (cleaned.comment !== review.comment) {
                await review.update(cleaned);
                reviewsCleaned++;
                console.log(`✅ Cleaned review: ${review.id}`);
            }
        }

        // Clean Categories
        const categories = await db.category.findAll();
        let categoriesCleaned = 0;

        for (const category of categories) {
            const cleaned = {
                name: completeSanitize(category.name),
                description: category.description ? completeSanitize(category.description) : null
            };

            if (cleaned.name !== category.name || 
                (category.description && cleaned.description !== category.description)) {
                
                await category.update(cleaned);
                categoriesCleaned++;
                console.log(`✅ Cleaned category: ${category.id}`);
            }
        }

        // Clean Users
        const users = await db.user.findAll();
        let usersCleaned = 0;

        for (const user of users) {
            const cleaned = {
                name: completeSanitize(user.name),
                phone: completeSanitize(user.phone)
            };

            if (cleaned.name !== user.name || cleaned.phone !== user.phone) {
                await user.update(cleaned);
                usersCleaned++;
                console.log(`✅ Cleaned user: ${user.id}`);
            }
        }

        console.log('\n' + '='.repeat(60));
        console.log('🎉 Database cleanup complete!\n');
        console.log(`📊 Summary:`);
        console.log(`   Products cleaned: ${productsCleaned}`);
        console.log(`   Reviews cleaned: ${reviewsCleaned}`);
        console.log(`   Categories cleaned: ${categoriesCleaned}`);
        console.log(`   Users cleaned: ${usersCleaned}`);
        console.log('='.repeat(60));

        process.exit(0);

    } catch (error) {
        console.error('❌ Error cleaning database:', error);
        process.exit(1);
    }
}

// Run cleanup
cleanDatabase();
