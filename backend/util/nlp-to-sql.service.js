const { Op } = require('sequelize');

/**
 * Natural Language to SQL Query Builder
 * Converts user queries into Sequelize query objects
 */

// ─────────────────────────────────────────────────────────────
// PATTERN MATCHERS
// ─────────────────────────────────────────────────────────────

const PATTERNS = {
    // Name patterns
    startsWith: /(?:name|product|item)s?\s+(?:starts?|starting|begin(?:s|ning)?)\s+with\s+['"]?([a-z0-9\- ]+?)['"]?(?=\s+and|\s+or|,|$)/i,
    endsWith: /(?:name|product|item)s?\s+(?:ends?|ending)\s+with\s+['"]?([a-z0-9\- ]+?)['"]?(?=\s+and|\s+or|,|$)/i,
    contains: /(?:name|product|item)s?\s+(?:contains?|containing|includes?|including|has|having)\s+['"]?([a-z0-9\- ]+?)['"]?(?=\s+and|\s+or|,|$)/i,
    
    // Price patterns
    priceRange: /(?:price\s+)?(?:between|from)\s*(?:rs\.?|₹|\\$)?\s*([\\d]+(?:[\\.,]\\d+)?)\s*([kK]|thousand|lakh)?\s*(?:and|to|-)?\s*(?:rs\.?|₹|\\$)?\s*([\\d]+(?:[\\.,]\\d+)?)\s*([kK]|thousand|lakh)?/i,
    priceUnder: /(?:price\s+)?(?:under|below|less than|upto|up to|within|max|maximum)\s*(?:rs\.?|₹|\\$)?\s*([\\d]+(?:[\\.,]\\d+)?)\s*([kK]|thousand|lakh)?/i,
    priceAbove: /(?:price\s+)?(?:over|above|more than|min|minimum|at least|starting|from)\s*(?:rs\.?|₹|\\$)?\s*([\\d]+(?:[\\.,]\\d+)?)\s*([kK]|thousand|lakh)?/i,
    priceEquals: /(?:price\s+)?(?:equals?|exactly|is)\s*(?:rs\.?|₹|\\$)?\s*([\\d]+(?:[\\.,]\\d+)?)\s*([kK]|thousand|lakh)?/i,
    
    // Brand patterns
    brand: /(?:brand|manufacturer|company)\s+(?:is|equals?|=)\s+['"]?([a-z0-9\- ]+?)['"]?(?=\s+and|\s+or|,|$)/i,
    brands: /(?:brand|manufacturer)\s+(?:in|one of|any of)\s+\\(([^)]+)\\)/i,
    notBrand: /(?:not|except|excluding)\s+(?:brand\s+)?['"]?([a-z0-9\- ]+?)['"]?(?=\s+and|\s+or|,|$)/i,
    
    // Category patterns
    category: /(?:category|type|kind)\s+(?:is|equals?|=)\s+['"]?([a-z0-9\\s\- ]+?)['"]?(?=\s+and|\s+or|,|$)/i,
    categories: /(?:category|type)\s+(?:in|one of)\s+\\(([^)]+)\\)/i,
    
    // Stock patterns
    inStock: /(?:in stock|available|has stock)/i,
    outOfStock: /(?:out of stock|unavailable|no stock)/i,
    stockGreaterThan: /stock\s+(?:greater than|more than|above|>)\s+(\\d+)/i,
    
    // Rating patterns
    ratingAbove: /rating\s+(?:above|greater than|more than|>|>=)\s+([\\d.]+)/i,
    ratingBelow: /rating\s+(?:below|less than|<|<=)\s+([\\d.]+)/i,
    ratingEquals: /rating\s+(?:equals?|is|=)\s+([\\d.]+)/i,
    
    // Sorting patterns
    sortByPriceAsc: /(?:sort|order)\s+by\s+price\s+(?:asc|ascending|low to high|lowest|cheapest first)/i,
    sortByPriceDesc: /(?:sort|order)\s+by\s+price\s+(?:desc|descending|high to low|highest|expensive first)/i,
    sortByRatingDesc: /(?:sort|order)\s+by\s+rating\s+(?:desc|descending|high to low|highest|best)/i,
    sortByRatingAsc: /(?:sort|order)\s+by\s+rating\s+(?:asc|ascending|low to high|lowest|worst)/i,
    sortByName: /(?:sort|order)\s+by\s+name\s+(?:asc|ascending|a-z|alphabetically)?/i,
    
    // Limit patterns
    limit: /(?:limit|top|first|show)\s+(\\d+)/i,
    
    // Aggregate patterns
    count: /(?:count|how many|number of)/i,
    average: /(?:average|avg|mean)\s+(?:price|rating)/i,
    maxPrice: /(?:maximum|max|highest)\s+price/i,
    minPrice: /(?:minimum|min|lowest)\s+price/i,
    
    // Featured
    featured: /(?:featured|popular|trending)/i,
};

// ─────────────────────────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────────────────────────

function parsePrice(value, unit) {
    let price = parseFloat(value);
    const lowerUnit = (unit || '').toLowerCase();
    if (lowerUnit === 'k' || lowerUnit === 'thousand') price *= 1000;
    if (lowerUnit === 'lakh') price *= 100000;
    return price;
}

function extractKeywords(query) {
    // Common product type keywords
    const productTypes = {
        phone: ['phone', 'smartphone', 'mobile', 'cellphone', 'iphone', 'android'],
        laptop: ['laptop', 'notebook', 'macbook', 'computer', 'ultrabook'],
        watch: ['watch', 'smartwatch', 'wearable', 'timepiece'],
        headphones: ['headphones', 'earphones', 'earbuds', 'headset', 'airpods', 'tws'],
        tv: ['tv', 'television', 'smart tv', 'led', 'oled'],
        camera: ['camera', 'dslr', 'mirrorless', 'webcam'],
        tablet: ['tablet', 'ipad', 'tab'],
        speaker: ['speaker', 'soundbar', 'bluetooth speaker'],
    };
    
    const queryLower = query.toLowerCase();
    for (const [type, keywords] of Object.entries(productTypes)) {
        if (keywords.some(kw => queryLower.includes(kw))) {
            return type;
        }
    }
    return null;
}

// ─────────────────────────────────────────────────────────────
// MAIN QUERY BUILDER
// ─────────────────────────────────────────────────────────────

function buildSequelizeQuery(query) {
    const where = {};
    const options = {
        where,
        order: [],
        include: []
    };
    
    let isAggregateQuery = false;
    let aggregateType = null;
    
    // ─────────────────────────────────────────────────────────
    // 1. NAME CONSTRAINTS
    // ─────────────────────────────────────────────────────────
    
    let match;
    
    // LIKE 'S%' → starts with
    if ((match = query.match(PATTERNS.startsWith))) {
        where.name = { [Op.like]: `${match[1]}%` };
    }
    
    // LIKE '%Pro' → ends with
    if ((match = query.match(PATTERNS.endsWith))) {
        where.name = { [Op.like]: `%${match[1]}` };
    }
    
    // LIKE '%Galaxy%' → contains
    if ((match = query.match(PATTERNS.contains))) {
        where.name = { [Op.like]: `%${match[1]}%` };
    }
    
    // ─────────────────────────────────────────────────────────
    // 2. PRICE CONSTRAINTS
    // ─────────────────────────────────────────────────────────
    
    // BETWEEN X AND Y
    if ((match = query.match(PATTERNS.priceRange))) {
        const min = parsePrice(match[1], match[2]);
        const max = parsePrice(match[3], match[4]);
        where.price = { [Op.between]: [Math.min(min, max), Math.max(min, max)] };
    }
    // < or <= (under, below)
    else if ((match = query.match(PATTERNS.priceUnder))) {
        const max = parsePrice(match[1], match[2]);
        where.price = { [Op.lte]: max };
    }
    // > or >= (above, over)
    else if ((match = query.match(PATTERNS.priceAbove))) {
        const min = parsePrice(match[1], match[2]);
        where.price = { [Op.gte]: min };
    }
    // = (equals)
    else if ((match = query.match(PATTERNS.priceEquals))) {
        const price = parsePrice(match[1], match[2]);
        where.price = { [Op.eq]: price };
    }
    
    // ─────────────────────────────────────────────────────────
    // 3. BRAND CONSTRAINTS
    // ─────────────────────────────────────────────────────────
    
    // Single brand: brand = 'Samsung'
    if ((match = query.match(PATTERNS.brand))) {
        where.brand = { [Op.like]: `%${match[1]}%` }; // Fuzzy match
    }
    
    // Multiple brands: IN ('Samsung', 'Apple', 'Sony')
    if ((match = query.match(PATTERNS.brands))) {
        const brands = match[1].split(',').map(b => b.trim().replace(/['"]/g, ''));
        where.brand = { [Op.in]: brands };
    }
    
    // NOT brand
    if ((match = query.match(PATTERNS.notBrand))) {
        where.brand = { [Op.notLike]: `%${match[1]}%` };
    }
    
    // ─────────────────────────────────────────────────────────
    // 4. CATEGORY CONSTRAINTS
    // ─────────────────────────────────────────────────────────
    
    // Add Category include for filtering
    options.include.push({
        model: null, // Will be set in controller: Category model
        as: 'Category',
        attributes: ['id', 'name'],
        required: false
    });
    
    // Single category
    if ((match = query.match(PATTERNS.category))) {
        // This will be handled in controller using Category.name filter
        options.categoryFilter = match[1];
    }
    
    // Multiple categories: IN (...)
    if ((match = query.match(PATTERNS.categories))) {
        const categories = match[1].split(',').map(c => c.trim().replace(/['"]/g, ''));
        options.categoriesFilter = categories;
    }
    
    // Detect category from keywords (phone, laptop, etc.)
    const detectedType = extractKeywords(query);
    if (detectedType && !options.categoryFilter) {
        options.categoryFilter = detectedType;
    }
    
    // ─────────────────────────────────────────────────────────
    // 5. STOCK CONSTRAINTS
    // ─────────────────────────────────────────────────────────
    
    if (PATTERNS.inStock.test(query)) {
        where.stock = { [Op.gt]: 0 };
    }
    
    if (PATTERNS.outOfStock.test(query)) {
        where.stock = { [Op.eq]: 0 };
    }
    
    if ((match = query.match(PATTERNS.stockGreaterThan))) {
        where.stock = { [Op.gt]: parseInt(match[1]) };
    }
    
    // ─────────────────────────────────────────────────────────
    // 6. RATING CONSTRAINTS
    // ─────────────────────────────────────────────────────────
    
    if ((match = query.match(PATTERNS.ratingAbove))) {
        where.rating = { [Op.gte]: parseFloat(match[1]) };
    }
    
    if ((match = query.match(PATTERNS.ratingBelow))) {
        where.rating = { [Op.lte]: parseFloat(match[1]) };
    }
    
    if ((match = query.match(PATTERNS.ratingEquals))) {
        where.rating = { [Op.eq]: parseFloat(match[1]) };
    }
    
    // "Best rated" or "top rated"
    if (/(?:best|top|highest)\s+rated/i.test(query)) {
        options.order.push(['rating', 'DESC']);
    }
    
    // ─────────────────────────────────────────────────────────
    // 7. FEATURED
    // ─────────────────────────────────────────────────────────
    
    if (PATTERNS.featured.test(query)) {
        where.isFeatured = true;
    }
    
    // ─────────────────────────────────────────────────────────
    // 8. SORTING (ORDER BY)
    // ─────────────────────────────────────────────────────────
    
    if (PATTERNS.sortByPriceAsc.test(query) || /cheap|budget|affordable|lowest price/i.test(query)) {
        options.order.push(['price', 'ASC']);
    }
    
    if (PATTERNS.sortByPriceDesc.test(query) || /expensive|premium|highest price/i.test(query)) {
        options.order.push(['price', 'DESC']);
    }
    
    if (PATTERNS.sortByRatingDesc.test(query)) {
        options.order.push(['rating', 'DESC']);
    }
    
    if (PATTERNS.sortByRatingAsc.test(query)) {
        options.order.push(['rating', 'ASC']);
    }
    
    if (PATTERNS.sortByName.test(query)) {
        options.order.push(['name', 'ASC']);
    }
    
    // Default sorting if none specified
    if (options.order.length === 0) {
        options.order.push(['createdAt', 'DESC']); // Newest first
    }
    
    // ─────────────────────────────────────────────────────────
    // 9. LIMIT
    // ─────────────────────────────────────────────────────────
    
    if ((match = query.match(PATTERNS.limit))) {
        options.limit = parseInt(match[1]);
    } else {
        options.limit = 50; // Default limit
    }
    
    // ─────────────────────────────────────────────────────────
    // 10. AGGREGATES (COUNT, AVG, MAX, MIN)
    // ─────────────────────────────────────────────────────────
    
    if (PATTERNS.count.test(query)) {
        isAggregateQuery = true;
        aggregateType = 'count';
    }
    
    if (PATTERNS.average.test(query)) {
        isAggregateQuery = true;
        aggregateType = 'average';
        if (/average\s+price/i.test(query)) {
            options.aggregateField = 'price';
        } else if (/average\s+rating/i.test(query)) {
            options.aggregateField = 'rating';
        }
    }
    
    if (PATTERNS.maxPrice.test(query)) {
        isAggregateQuery = true;
        aggregateType = 'max';
        options.aggregateField = 'price';
    }
    
    if (PATTERNS.minPrice.test(query)) {
        isAggregateQuery = true;
        aggregateType = 'min';
        options.aggregateField = 'price';
    }
    
    return {
        options,
        isAggregateQuery,
        aggregateType,
        query: query // Original query for logging
    };
}

// ─────────────────────────────────────────────────────────────
// QUERY EXPLANATION GENERATOR
// ─────────────────────────────────────────────────────────────

function explainQuery(queryObj) {
    const { options, isAggregateQuery, aggregateType } = queryObj;
    const explanation = [];
    
    if (isAggregateQuery) {
        explanation.push(`Aggregate: ${aggregateType.toUpperCase()}`);
        if (options.aggregateField) {
            explanation.push(`Field: ${options.aggregateField}`);
        }
    }
    
    if (Object.keys(options.where).length > 0) {
        explanation.push('Filters:');
        for (const [field, condition] of Object.entries(options.where)) {
            if (condition[Op.like]) {
                const pattern = condition[Op.like];
                if (pattern.startsWith('%') && pattern.endsWith('%')) {
                    explanation.push(`  - ${field} CONTAINS '${pattern.slice(1, -1)}'`);
                } else if (pattern.startsWith('%')) {
                    explanation.push(`  - ${field} ENDS WITH '${pattern.slice(1)}'`);
                } else if (pattern.endsWith('%')) {
                    explanation.push(`  - ${field} STARTS WITH '${pattern.slice(0, -1)}'`);
                }
            } else if (condition[Op.between]) {
                explanation.push(`  - ${field} BETWEEN ${condition[Op.between][0]} AND ${condition[Op.between][1]}`);
            } else if (condition[Op.gte]) {
                explanation.push(`  - ${field} >= ${condition[Op.gte]}`);
            } else if (condition[Op.lte]) {
                explanation.push(`  - ${field} <= ${condition[Op.lte]}`);
            } else if (condition[Op.gt]) {
                explanation.push(`  - ${field} > ${condition[Op.gt]}`);
            } else if (condition[Op.lt]) {
                explanation.push(`  - ${field} < ${condition[Op.lt]}`);
            } else if (condition[Op.eq]) {
                explanation.push(`  - ${field} = ${condition[Op.eq]}`);
            } else if (condition[Op.in]) {
                explanation.push(`  - ${field} IN (${condition[Op.in].join(', ')})`);
            } else if (condition[Op.notLike]) {
                explanation.push(`  - ${field} NOT LIKE '${condition[Op.notLike]}'`);
            }
        }
    }
    
    if (options.categoryFilter) {
        explanation.push(`Category: ${options.categoryFilter}`);
    }
    
    if (options.order && options.order.length > 0) {
        explanation.push(`Sort: ${options.order.map(([f, d]) => `${f} ${d}`).join(', ')}`);
    }
    
    if (options.limit) {
        explanation.push(`Limit: ${options.limit}`);
    }
    
    return explanation.join('\n');
}

module.exports = {
    buildSequelizeQuery,
    explainQuery,
    parsePrice
};
