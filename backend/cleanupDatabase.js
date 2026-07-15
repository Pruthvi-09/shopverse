const { Sequelize } = require("sequelize");
require('dotenv').config();

const sequelize = new Sequelize('shopverse', 'root', 'pruthviraj@09', {
    host: 'localhost',
    dialect: 'mysql'
});

async function cleanupDatabase() {
    try {
        await sequelize.authenticate();
        console.log('Database connected successfully.');

        // Drop orphaned tables with foreign key constraints
        console.log('Dropping ordercoupons table...');
        await sequelize.query('DROP TABLE IF EXISTS `ordercoupons`;');
        console.log('ordercoupons table dropped.');

        console.log('Dropping coupons table...');
        await sequelize.query('DROP TABLE IF EXISTS `coupons`;');
        console.log('coupons table dropped.');

        console.log('\n✓ Database cleanup completed successfully!');
        console.log('You can now run "npm run dev" to start your application.');
        
        await sequelize.close();
        process.exit(0);
    } catch (error) {
        console.error('Error during cleanup:', error.message);
        await sequelize.close();
        process.exit(1);
    }
}

cleanupDatabase();
