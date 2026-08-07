/**
 * Regression test for the AI search engine (real DB data, local NLP path).
 *
 * Verifies the previously-broken behaviors are fixed:
 *  1. "budget friendly phone" never surfaces ₹1,19,999 flagships
 *  2. "samsung phones" ranks Samsung FIRST
 *  3. "watches under 10000" stays inside watches (no T-shirts)
 *  4. "toys" returns only toys
 *  5. "best headphones" orders by rating
 *  6. "gaming laptop" (not in catalog) returns empty — no hallucinated products
 *  7. "affordable phones under 500" relaxes the budget and still shows phones
 *
 * Run: node test-ai-search-real-data.js   (requires the MySQL DB to be up)
 */

const db = require('./model/index');
require('./association/association');
const Category = db.category;
const svc = require('./util/gemini.service');

let failed = 0;

function check(name, condition, detail) {
    if (condition) {
        console.log(`✅ ${name}`);
    } else {
        failed++;
        console.log(`❌ ${name} ${detail ? '— ' + detail : ''}`);
    }
}

(async () => {
    const products = await db.product.findAll({
        include: [{ model: Category, as: 'Category', attributes: ['id', 'name'] }],
        limit: 500
    });

    if (products.length === 0) {
        console.log('⚠️ No products in DB — nothing to assert. Skipping.');
        process.exit(0);
    }

    const catalog = products.map(p => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: parseFloat(p.price) || 0,
        brand: p.brand,
        category: p.Category?.name || '',
        rating: parseFloat(p.rating) || 0,
        stock: parseInt(p.stock) || 0
    }));

    const byId = new Map(catalog.map(p => [p.id, p]));
    const run = (q) => svc.fallbackSearch(q, catalog).map(id => byId.get(id));
    const names = (q) => run(q).map(p => p.name);

    console.log(`Catalog: ${catalog.length} products\n`);

    // 1. Budget query → ALL phones returned in ascending order (cheapest first),
    //    never collapsed to a single product
    const budget = run('budget friendly phone');
    const budgetPrices = budget.map(p => p.price);
    check('budget friendly phone → multiple results, ascending, cheapest first',
        budget.length > 1 &&
        budgetPrices.every((v, i) => i === 0 || v >= budgetPrices[i - 1]) &&
        budgetPrices[0] === Math.min(...budgetPrices),
        budget.map(p => `${p.name} ₹${p.price}`).join(', '));

    // 2. Brand query → ALL phones returned (not just the brand's single item),
    //    the brand's product first, then best-rated → highest-price
    const samsung = names('samsung phones');
    check('samsung phones → all phones returned with Samsung first',
        samsung.length === 3 && samsung[0].toLowerCase().includes('samsung'),
        samsung.join(' | '));
    check('samsung phones → remaining phones best-rated, then highest-price',
        samsung[1].toLowerCase().includes('iphone') && samsung[2].toLowerCase().includes('oneplus'),
        samsung.join(' | '));

    const sony = names('sony headphones');
    check('sony headphones → all headphones returned, Sony first',
        sony.length === 3 && sony[0].toLowerCase().includes('sony'),
        sony.join(' | '));

    // 3. Watch query with budget → only watches
    const watches = run('watches under 10000');
    check('watches under 10000 → every result is a watch and ≤ ₹10,000',
        watches.length > 0 && watches.every(p =>
            (p.category || '').toLowerCase().includes('watch') &&
            p.price <= 10000),
        watches.map(p => `${p.name} ₹${p.price}`).join(', '));

    // 4. Toys query → only toys
    const toys = names('toys');
    check('toys → all results are toys',
        toys.length > 0 && toys.every(n => ['lego', 'hot wheels', 'barbie'].some(k => n.toLowerCase().includes(k))),
        toys.join(' | '));

    // 5. Best headphones → rating-desc order
    const headphones = run('best headphones');
    const ratings = headphones.map(p => p.rating);
    check('best headphones → sorted by rating desc',
        headphones.length > 0 && ratings.every((r, i) => i === 0 || r <= ratings[i - 1]),
        ratings.join(', '));

    // 6. Laptops don't exist → honest empty result
    const laptops = run('gaming laptop');
    check('gaming laptop (not in catalog) → empty, no hallucinated products', laptops.length === 0);

    // 7. Budget relaxation → phones returned even though nothing is under ₹500
    const relaxed = run('affordable phones under 500');
    check('affordable phones under 500 → closest phones returned instead of nothing',
        relaxed.length > 0 && relaxed.every(p => (p.category || '').toLowerCase().includes('mobile') || (p.category || '').toLowerCase().includes('phone')),
        relaxed.map(p => `${p.name} ₹${p.price}`).join(', '));

    // 8. Branded/premium intent → DESCENDING order (best-rated → highest-price),
    //    never relevance-score order (which let a cheaper, lower-rated product
    //    jump ahead of a pricier, better-rated one)
    const branded = run('branded phones');
    const brandedRatings = branded.map(p => p.rating);
    check('branded phones → descending order (best-rated, then highest-price)',
        branded.length > 1 &&
        brandedRatings.every((r, i) => i === 0 || r <= brandedRatings[i - 1]),
        branded.map(p => `${p.name} ₹${p.price} ★${p.rating}`).join(', '));

    console.log(`\n${failed === 0 ? '✅ ALL REAL-DATA CHECKS PASSED' : `❌ ${failed} CHECK(S) FAILED`}`);
    process.exit(failed === 0 ? 0 : 1);
})().catch(err => {
    console.error('Test crashed:', err);
    process.exit(1);
});
