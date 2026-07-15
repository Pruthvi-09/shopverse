const OpenAi = require('openai'); // openai library import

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
                'X-Title': 'ShopVerse'
            }
        });
    } else {
        console.warn('⚠️ OPENROUTER_API_KEY not found in .env - AI search will use fallback only');
    }
} catch (error) {
    console.error('⚠️ Failed to initialize OpenRouter client:', error.message);
}

// ─────────────────────────────────────────────────────────────
// MODEL FALLBACK CHAIN
// If model #1 fails (rate limit / downtime), we try the next one.
// ─────────────────────────────────────────────────────────────
const MODEL_CHAIN = [
    'openai/gpt-4o-mini',                    // primary: fast + smart + cheap
    'google/gemini-flash-1.5',               // fallback 1: very fast, good NLP
    'anthropic/claude-3-haiku',              // fallback 2: reliable
    'meta-llama/llama-3.1-8b-instruct:free'  // fallback 3: free tier, last resort
];

// ─────────────────────────────────────────────────────────────
// SYNONYM / INTENT DICTIONARY (used by prompt + local fallback)
// ─────────────────────────────────────────────────────────────
const SYNONYMS = {
    phone: ['smartphone', 'mobile', 'mobiles', 'phones', 'cellphone', 'handset', 'iphone', 'android'],
    laptop: ['notebook', 'macbook', 'ultrabook', 'chromebook', 'computer', 'pc'],
    tv: ['television', 'smart tv', 'led', 'oled', 'monitor', 'display'],
    headphones: ['earphones', 'earbuds', 'headset', 'airpods', 'tws'],
    watch: ['smartwatch', 'wearable', 'fitness band', 'band'],
    tablet: ['ipad', 'tab', 'slate'],
    camera: ['dslr', 'mirrorless', 'webcam', 'gopro'],
    speaker: ['soundbar', 'bluetooth speaker', 'audio'],
    fridge: ['refrigerator', 'freezer'],
    ac: ['air conditioner', 'cooler', 'cooling'],
    shoes: ['sneakers', 'footwear', 'trainers', 'boots', 'sandals'],
    bag: ['backpack', 'handbag', 'luggage', 'purse']
};

const CHEAP_WORDS = ['cheap', 'affordable', 'budget', 'low price', 'inexpensive', 'economical', 'value', 'sasta'];
const PREMIUM_WORDS = ['premium', 'expensive', 'luxury', 'high end', 'high-end', 'flagship', 'top of the line', 'best quality'];
const QUALITY_WORDS = ['best', 'top', 'top rated', 'highest rated', 'popular', 'recommended', 'good'];
const NEWNESS_WORDS = ['latest', 'new', 'newest', 'recent', '2025', '2026', 'just released', 'upcoming'];

// ─────────────────────────────────────────────────────────────
// QUERY ANALYZER — extracts hard constraints locally (regex NLP)
// Works even before/without the AI call.
// ─────────────────────────────────────────────────────────────
function analyzeQuery(query) {
    const q = query.toLowerCase();

    // Numeric price extraction: "under 500", "below $300", "less than 20000",
    // "between 100 and 500", "around 1000", "over 2000", "500 to 1000", "10k to 50k"
    let minPrice = null, maxPrice = null;
    const num = '([\\d]+(?:[\\.,]\\d+)?)\\s*([kK]|thousand|lakh)?';
    const parseNum = (n, unit) => {
        let v = parseFloat(String(n).replace(/,/g, ''));
        const lowerUnit = (unit || '').toLowerCase();
        if (lowerUnit === 'k' || lowerUnit === 'thousand') v *= 1000;
        if (lowerUnit === 'lakh') v *= 100000;
        return v;
    };

    let m;
    // Match "under X", "below X", "less than X", "upto X", "max X"
    if ((m = q.match(new RegExp(`(?:under|below|less than|upto|up to|within|max|maximum)\\s*(?:rs\\.?|₹|\\$|usd|inr)?\\s*${num}`, 'i')))) {
        maxPrice = parseNum(m[1], m[2]);
    }
    // Match "over X", "above X", "more than X", "at least X", "starting X"
    if ((m = q.match(new RegExp(`(?:over|above|more than|min|minimum|at least|starting)\\s*(?:rs\\.?|₹|\\$|usd|inr)?\\s*${num}`, 'i')))) {
        minPrice = parseNum(m[1], m[2]);
    }
    // Match "between X and Y", "X to Y", "X - Y", "from X to Y"
    if ((m = q.match(new RegExp(`(?:between|from)?\\s*(?:rs\\.?|₹|\\$)?\\s*${num}\\s*(?:and|to|-)\\s*(?:rs\\.?|₹|\\$)?\\s*${num}`, 'i')))) {
        const a = parseNum(m[1], m[2]), b = parseNum(m[3], m[4]);
        if (a && b && a !== b) { 
            minPrice = Math.min(a, b); 
            maxPrice = Math.max(a, b); 
        }
    }
    // Match "around X", "about X", "approximately X"
    if (!minPrice && !maxPrice && (m = q.match(new RegExp(`(?:around|about|approx(?:imately)?|near)\\s*(?:rs\\.?|₹|\\$)?\\s*${num}`, 'i')))) {
        const v = parseNum(m[1], m[2]);
        minPrice = v * 0.7; maxPrice = v * 1.3; // ±30% window
    }

    // Negations: "not samsung", "no apple", "except sony", "without camera"
    const negations = [];
    const negRe = /(?:not|no|except|excluding|without|don'?t want)\s+([a-z0-9\- ]{2,25}?)(?=,|\.|$|\s(?:and|or|but|under|below|over)\b)/g;
    let n;
    while ((n = negRe.exec(q)) !== null) negations.push(n[1].trim());

    // "Starts with" pattern: "name starts with S", "products starting with A"
    let startsWithLetter = null;
    if ((m = q.match(/(?:name|product|item)s?\s+(?:starts?|starting|begin(?:s|ning)?)\s+with\s+([a-z])/i))) {
        startsWithLetter = m[1].toLowerCase();
    }

    // "Ends with" pattern: "name ends with X"
    let endsWithLetter = null;
    if ((m = q.match(/(?:name|product|item)s?\s+(?:ends?|ending)\s+with\s+([a-z])/i))) {
        endsWithLetter = m[1].toLowerCase();
    }

    // "Contains" pattern: "name contains X"
    let nameContains = null;
    if ((m = q.match(/(?:name|product|item)s?\s+(?:contains?|containing|includes?|including|has|having)\s+([a-z0-9\- ]{2,25}?)(?=\s+and|\s+or|,|$)/i))) {
        nameContains = m[1].trim().toLowerCase();
    }

    return {
        minPrice,
        maxPrice,
        negations,
        startsWithLetter,
        endsWithLetter,
        nameContains,
        wantsCheap: CHEAP_WORDS.some(w => q.includes(w)),
        wantsPremium: PREMIUM_WORDS.some(w => q.includes(w)),
        wantsBestRated: QUALITY_WORDS.some(w => q.includes(w)),
        wantsLatest: NEWNESS_WORDS.some(w => q.includes(w)),
        // Queries about the outside world benefit from web search:
        needsWebSearch: NEWNESS_WORDS.some(w => q.includes(w)) ||
            /vs|versus|compare|review|which is better|worth (it|buying)|trending/.test(q)
    };
}

// ─────────────────────────────────────────────────────────────
// PROMPT BUILDER — "next level" NLP instructions for the AI
// ─────────────────────────────────────────────────────────────
function buildPrompt(query, products, analysis) {
    // Send a slim catalog to save tokens (id + searchable fields only)
    const slimProducts = products.map(p => ({
        id: p.id,
        name: p.name,
        brand: p.brand,
        category: p.category,
        price: p.price,
        rating: p.rating,
        stock: p.stock,
        description: (p.description || '').slice(0, 200)
    }));

    return `You are an expert product-search engine for the ShopVerse e-commerce platform.

USER QUERY: "${query}"

DETECTED CONSTRAINTS (from pre-analysis, treat as hard rules):
${JSON.stringify(analysis, null, 2)}

AVAILABLE PRODUCTS:
${JSON.stringify(slimProducts, null, 2)}

UNDERSTAND EVERY KIND OF QUERY:
1. PRICE — keywords ("cheap", "budget", "premium") AND numbers ("under 500", "between 1k and 5k", "around ₹20000"). Respect min/max strictly.
2. CATEGORY & SYNONYMS — "notebook"="laptop", "mobile"="smartphone", "earbuds"="headphones", "TWS"="wireless earbuds", etc.
3. BRAND — exact and fuzzy ("samsng"→Samsung, "aple"→Apple). Handle misspellings.
4. FEATURES & SPECS — "128GB", "5G", "waterproof", "noise cancelling", "16GB RAM", "OLED".
5. USE-CASE / INTENT — "for gaming"→high specs; "for students"→budget laptops; "gift for mom"→popular giftable items; "for travel"→portable/light; "for office"→professional.
6. QUALITY — "best", "top rated"→sort by rating desc. "Popular"→rating + reviews.
7. NEWNESS — "latest", "new"→newest models first.
8. COMPARISONS — "iPhone vs Samsung"→return both groups, best matches first.
9. NEGATION — "phones but not Apple"→EXCLUDE negated brands/features entirely.
10. NAME CONSTRAINTS — "name starts with S"→ONLY products whose name starts with S (case-insensitive). "name contains X"→name must include X. "name ends with Y"→name must end with Y.
11. MULTILINGUAL & CASUAL — handle Hindi/Hinglish ("sasta phone"="cheap phone"), typos, slang, incomplete sentences, questions ("what should I buy for...").
12. VAGUE QUERIES — "something nice under 1000"→best-rated items in budget across categories.
13. AVAILABILITY — prefer in-stock items (stock > 0) unless user says otherwise.

RULES:
- Return ONLY a JSON array of product IDs, e.g. [3, 1, 7]
- Order strictly by relevance (best match first)
- Maximum 10 IDs
- Never invent IDs — only use IDs from AVAILABLE PRODUCTS
- Empty array [] ONLY if truly nothing matches after considering synonyms and intent
- No explanations, no markdown, no code fences — just the array`;
}

// ─────────────────────────────────────────────────────────────
// ROBUST PARSER — handles arrays, code fences, JSON objects, text
// ─────────────────────────────────────────────────────────────
function parseProductIds(text, products) {
    if (!text) return [];
    const cleaned = text.replace(/```(?:json)?/gi, '').trim();
    let ids = [];

    const arrMatch = cleaned.match(/\[[\d,\s"']*\]/);
    if (arrMatch) {
        try { ids = JSON.parse(arrMatch[0].replace(/'/g, '"')); } catch (_) { /* ignore */ }
    }
    if (ids.length === 0) {
        try {
            const obj = JSON.parse(cleaned);
            if (Array.isArray(obj)) ids = obj;
            else if (Array.isArray(obj.ids)) ids = obj.ids;
            else if (Array.isArray(obj.productIds)) ids = obj.productIds;
        } catch (_) { /* ignore */ }
    }

    // Validate: keep only IDs that actually exist in the catalog
    const validIds = new Set(products.map(p => String(p.id)));
    return ids
        .map(id => (typeof id === 'string' ? id.trim() : id))
        .filter(id => validIds.has(String(id)))
        .slice(0, 10);
}

// ─────────────────────────────────────────────────────────────
// MAIN SERVICE
// ─────────────────────────────────────────────────────────────
const openRouterService = {

    async intelligentSearch(query, products) {
        const analysis = analyzeQuery(query);
        console.log('🔍 Query Analysis:', JSON.stringify(analysis, null, 2));
        
        // If no API key, skip AI and go directly to fallback
        if (!openai) {
            console.log('⚠️ No OpenRouter API key, using local fallback search directly');
            return this.fallbackSearch(query, products, analysis);
        }
        
        const prompt = buildPrompt(query, products, analysis);

        // Try each model in the chain until one succeeds
        for (const model of MODEL_CHAIN) {
            try {
                // OpenRouter web search: append ":online" to any model name.
                // Only used when the query needs fresh outside knowledge
                // ("latest", "vs", "review"...) because it costs extra per call.
                const modelName = analysis.needsWebSearch ? `${model}:online` : model;

                console.log(`🔎 Trying model: ${modelName}`);

                const completion = await openai.chat.completions.create({
                    model: modelName,
                    messages: [
                        {
                            role: 'system',
                            content: 'You are a precise product search engine. You ALWAYS respond with only a JSON array of product IDs and nothing else.'
                        },
                        { role: 'user', content: prompt }
                    ],
                    temperature: 0.1,  // near-deterministic → consistent search results
                    max_tokens: 300
                });

                const text = completion.choices?.[0]?.message?.content?.trim();
                console.log(`OpenRouter raw response (${modelName}):`, text);

                const productIds = parseProductIds(text, products);

                if (productIds.length > 0) {
                    console.log('✅ Extracted product IDs:', productIds);
                    return productIds;
                }

                // AI genuinely found nothing — verify with local fallback before
                // returning empty, so real matches are never missed
                console.log('⚠️ AI returned empty result, verifying with local search');
                const local = this.fallbackSearch(query, products, analysis);
                return local;

            } catch (error) {
                console.error(`❌ Model ${model} failed:`, error.message);
                // continue → next model in the chain
            }
        }

        // Every AI model failed → pure local NLP fallback
        console.log('⚠️ All AI models failed, using local fallback search');
        return this.fallbackSearch(query, products, analysis);
    },

    // ─────────────────────────────────────────────────────────
    // LOCAL FALLBACK — synonym expansion, fuzzy match, price
    // filters, rating boost. No AI needed, always works offline.
    // ─────────────────────────────────────────────────────────
    fallbackSearch(query, products, analysis = null) {
        console.log('Running local fallback search for:', query);
        const a = analysis || analyzeQuery(query);
        console.log('Fallback analysis:', JSON.stringify(a, null, 2));
        const queryLower = query.toLowerCase();

        // Expand keywords with synonyms ("mobile" also matches "smartphone")
        let keywords = queryLower.split(/\s+/).filter(w => w.length > 1);
        const expanded = new Set(keywords);
        for (const [base, syns] of Object.entries(SYNONYMS)) {
            if (keywords.some(k => k === base || syns.some(s => s.includes(k) || k.includes(s)))) {
                expanded.add(base);
                syns.forEach(s => expanded.add(s));
            }
        }
        keywords = [...expanded];

        const STOPWORDS = new Set([
            'the', 'a', 'an', 'in', 'on', 'at', 'for', 'with', 'and', 'or', 'but',
            'find', 'show', 'list', 'range', 'price', 'between', 'to', 'from', 'of',
            'is', 'are', 'under', 'over', 'within', 'below', 'above', 'than', 'want',
            'want', 'latest', 'new', 'best', 'top', 'most'
        ]);
        keywords = keywords.filter(k =>
            !STOPWORDS.has(k) &&
            !/^(?:rs\.?|₹|\$|usd|inr|k|thousand|lakh)$/i.test(k) &&
            !/^\d/.test(k)
        );

        console.log('Extracted keywords:', keywords);

        const matchedTypeEntries = Object.entries(SYNONYMS).filter(([base, syns]) => {
            const terms = [base, ...syns]
                .map(term => term.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'));
            const regex = new RegExp(`\\b(?:${terms.join('|')})s?\\b`, 'i');
            return regex.test(queryLower);
        });
        const hasProductTypeIntent = matchedTypeEntries.length > 0;
        console.log('Has product type intent:', hasProductTypeIntent, matchedTypeEntries.map(e => e[0]));
        
        const productTypeRegex = hasProductTypeIntent
            ? new RegExp(`\\b(?:${matchedTypeEntries.flatMap(([base, syns]) => [base, ...syns])
                .map(term => term.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'))
                .join('|')})s?\\b`, 'i')
            : null;

        const candidateProducts = hasProductTypeIntent
            ? products.filter(p => {
                const searchText = `${p.name} ${p.description || ''} ${p.brand || ''} ${p.category || ''}`.toLowerCase();
                return productTypeRegex.test(searchText);
            })
            : products;

        console.log('Candidate products count:', candidateProducts.length);

        if (hasProductTypeIntent && candidateProducts.length === 0) {
            console.log('No products match the requested product type, returning empty result');
            return [];
        }

        // Simple fuzzy match: keyword within edit-distance 1 of a word
        const fuzzyMatch = (word, keyword) => {
            if (word.includes(keyword) || keyword.includes(word)) return true;
            if (Math.abs(word.length - keyword.length) > 1 || keyword.length < 4) return false;
            let diff = 0;
            const [s, l] = word.length <= keyword.length ? [word, keyword] : [keyword, word];
            let i = 0, j = 0;
            while (i < s.length && j < l.length) {
                if (s[i] === l[j]) { i++; j++; }
                else { diff++; if (diff > 1) return false; if (s.length === l.length) i++; j++; }
            }
            return diff + (l.length - j) <= 1;
        };

        const maxPrice = Math.max(...products.map(p => p.price || 0), 1);

        const scored = candidateProducts
            // Hard filters first: numeric price range + negations + name constraints
            .filter(p => {
                const price = parseFloat(p.price);
                if (a.minPrice != null && (isNaN(price) || price < a.minPrice)) return false;
                if (a.maxPrice != null && (isNaN(price) || price > a.maxPrice)) return false;
                
                const text = `${p.name} ${p.brand || ''} ${p.description || ''} ${p.category || ''}`.toLowerCase();
                if (a.negations.some(neg => text.includes(neg))) return false;
                
                // Apply name constraints (STRICT filters)
                const productName = (p.name || '').toLowerCase();
                if (a.startsWithLetter && !productName.startsWith(a.startsWithLetter)) {
                    return false;
                }
                if (a.endsWithLetter && !productName.endsWith(a.endsWithLetter)) {
                    return false;
                }
                if (a.nameContains && !productName.includes(a.nameContains)) {
                    return false;
                }
                
                return true;
            })
            .map(product => {
                let score = 0;
                const searchText = `${product.name} ${product.description || ''} ${product.brand || ''} ${product.category || ''}`.toLowerCase();
                const words = searchText.split(/[\s,.\-\/]+/);

                keywords.forEach(keyword => {
                    if (searchText.includes(keyword)) score += 10;               // exact/substring
                    else if (words.some(w => fuzzyMatch(w, keyword))) score += 6; // typo-tolerant
                });

                // Price intent boosts
                if ((a.wantsCheap) && product.price) {
                    score += ((maxPrice - product.price) / maxPrice) * 50;
                }
                if (a.wantsPremium && product.price) {
                    score += (product.price / maxPrice) * 50;
                }

                // Quality intent → rating boost
                if (a.wantsBestRated && product.rating) {
                    score += product.rating * 8;
                }

                // Prefer in-stock items
                if (product.stock !== undefined && product.stock <= 0) score *= 0.3;

                return { id: product.id, score };
            })
            .filter(item => item.score > 0)
            .sort((x, y) => y.score - x.score)
            .slice(0, 10);

        console.log('Scored products:', scored);

        // If keyword scoring found nothing but a price range exists,
        // return items in that range sorted appropriately.
        // Do not do this when the query strongly identifies a product type.
        if (scored.length === 0 && (a.minPrice != null || a.maxPrice != null || a.wantsCheap || a.wantsBestRated) && !hasProductTypeIntent) {
            const inRange = products
                .filter(p => {
                    const price = parseFloat(p.price);
                    return !isNaN(price) &&
                        (a.minPrice == null || price >= a.minPrice) &&
                        (a.maxPrice == null || price <= a.maxPrice);
                })
                .sort((x, y) => a.wantsBestRated
                    ? (y.rating || 0) - (x.rating || 0)
                    : (x.price || 0) - (y.price || 0))
                .slice(0, 10)
                .map(p => p.id);
            console.log('Fallback (range-only) results:', inRange);
            return inRange;
        }

        if (scored.length === 0 && hasProductTypeIntent) {
            console.log('No keyword match found for product-type query, returning empty result');
            return [];
        }

        console.log('Fallback results:', scored.map(s => s.id));
        return scored.map(s => s.id);
    }
};

module.exports = openRouterService;