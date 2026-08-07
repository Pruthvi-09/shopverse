const OpenAi = require('openai'); // openai library import (OpenAI-compatible providers)
const axios = require('axios');   // used for Cohere REST API

// ─────────────────────────────────────────────────────────────
// MULTI-PROVIDER SETUP
// The AI search tries every configured provider in order until
// one returns a usable result. Add keys in .env:
//   OPENROUTER_API_KEY, GROQ_API_KEY, TOGETHER_API_KEY,
//   GEMINI_API_KEY, COHERE_API_KEY
// ─────────────────────────────────────────────────────────────

function createOpenAIClient(name, baseURL, apiKey, models) {
    if (!apiKey) return null;
    try {
        return {
            name,
            kind: 'openai',
            models,
            client: new OpenAi({
                baseURL,
                apiKey,
                defaultHeaders: {
                    'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:5173',
                    'X-Title': 'ShopVerse'
                }
            })
        };
    } catch (error) {
        console.error(`⚠️ Failed to initialize ${name} client:`, error.message);
        return null;
    }
}

// Registered providers (in priority order)
const PROVIDERS = [];

// 1) OpenRouter — broadest model selection
const openRouterProvider = createOpenAIClient(
    'openrouter',
    'https://openrouter.ai/api/v1',
    process.env.OPENROUTER_API_KEY,
    [
        'openai/gpt-4o-mini',                    // primary: fast + smart + cheap
        'google/gemini-flash-1.5',               // fallback: very fast, good NLP
        'anthropic/claude-3-haiku',              // fallback: reliable
        'meta-llama/llama-3.1-8b-instruct:free'  // last resort: free tier
    ]
);
if (openRouterProvider) PROVIDERS.push(openRouterProvider);

// 2) Groq — ultra-fast Llama models
const groqProvider = createOpenAIClient(
    'groq',
    'https://api.groq.com/openai/v1',
    process.env.GROQ_API_KEY,
    [
        'llama-3.3-70b-versatile',
        'llama-3.1-8b-instant'
    ]
);
if (groqProvider) PROVIDERS.push(groqProvider);

// 3) Together AI — open-source models, OpenAI-compatible
const togetherProvider = createOpenAIClient(
    'together',
    'https://api.together.xyz/v1',
    process.env.TOGETHER_API_KEY,
    [
        'meta-llama/Llama-3.3-70B-Instruct-Turbo',
        'meta-llama/Llama-3.1-8B-Instruct-Turbo'
    ]
);
if (togetherProvider) PROVIDERS.push(togetherProvider);

// 4) Google Gemini — via @google/generative-ai SDK
if (process.env.GEMINI_API_KEY) {
    try {
        const { GoogleGenerativeAI } = require('@google/generative-ai');
        PROVIDERS.push({
            name: 'gemini',
            kind: 'gemini',
            models: ['gemini-2.0-flash', 'gemini-1.5-flash'],
            genAI: new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
        });
    } catch (error) {
        console.error('⚠️ Failed to initialize Gemini client:', error.message);
    }
}

// 5) Cohere — Command models via REST API
if (process.env.COHERE_API_KEY) {
    PROVIDERS.push({
        name: 'cohere',
        kind: 'cohere',
        models: ['command-r-plus', 'command-r'],
        apiKey: process.env.COHERE_API_KEY
    });
}

// ─────────────────────────────────────────────────────────────
// UNIFIED CHAT COMPLETER — dispatches to the right provider SDK
// ─────────────────────────────────────────────────────────────
async function completeChat(provider, model, messages, opts = {}) {
    const temperature = opts.temperature ?? 0.1;
    const maxTokens = opts.maxTokens ?? 300;
    const systemContent = messages.find(m => m.role === 'system')?.content || '';
    const userContent = messages.filter(m => m.role === 'user').map(m => m.content).join('\n\n');

    // OpenAI-compatible (OpenRouter, Groq, Together)
    if (provider.kind === 'openai') {
        const completion = await provider.client.chat.completions.create({
            model,
            messages,
            temperature,
            max_tokens: maxTokens
        });
        return completion.choices?.[0]?.message?.content?.trim() || '';
    }

    // Google Gemini
    if (provider.kind === 'gemini') {
        const gm = provider.genAI.getGenerativeModel({ model });
        const prompt = systemContent ? `${systemContent}\n\n${userContent}` : userContent;
        const result = await gm.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature, maxOutputTokens: maxTokens }
        });
        const response = await result.response;
        return (typeof response.text === 'function' ? response.text() : '')?.trim() || '';
    }

    // Cohere REST API (v1 chat: returns { text })
    if (provider.kind === 'cohere') {
        const res = await axios.post(
            'https://api.cohere.com/v1/chat',
            {
                model,
                preamble: systemContent || undefined,
                message: userContent,
                temperature,
                max_tokens: maxTokens
            },
            { headers: { Authorization: `Bearer ${provider.apiKey}` } }
        );
        return (res.data?.text || '').trim();
    }

    return '';
}

// Flatten providers × models into a single try-in-order chain
function buildModelChain() {
    const chain = [];
    for (const provider of PROVIDERS) {
        for (const model of provider.models) {
            chain.push({ provider, model });
        }
    }
    return chain;
}

// Reject a slow/stuck AI call so the search always finishes fast
function withTimeout(promise, ms = 15000) {
    return Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error(`AI request timed out after ${ms}ms`)), ms))
    ]);
}

// ─────────────────────────────────────────────────────────────
// SYNONYM / INTENT DICTIONARY (used by prompt + local engine)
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
    bag: ['backpack', 'handbag', 'luggage', 'purse'],
    toys: ['toy', 'lego', 'barbie', 'doll', 'dolls', 'action figure', 'action figures', 'hot wheels', 'playset', 'building blocks', 'puzzle', 'board game'],
    clothing: ['shirt', 'shirts', 'tshirt', 't-shirt', 'tee', 'jeans', 'denim', 'dress', 'dresses', 'apparel', 'fashion', 'hoodie', 'jacket', 'sweater', 'pants', 'trousers', 'shorts', 'crop top', 'crop tops']
};

const CHEAP_WORDS = ['cheap', 'affordable', 'budget', 'low price', 'inexpensive', 'economical', 'value', 'sasta'];
const PREMIUM_WORDS = ['premium', 'expensive', 'luxury', 'high end', 'high-end', 'flagship', 'top of the line', 'best quality', 'branded', 'top brand', 'top brands', 'name brand', 'name brands', 'reputed', 'prestigious', 'well known brand', 'well-known brand'];
const QUALITY_WORDS = ['best', 'top', 'top rated', 'highest rated', 'popular', 'recommended', 'good'];
const NEWNESS_WORDS = ['latest', 'new', 'newest', 'recent', '2025', '2026', 'just released', 'upcoming'];

function escapeRe(t) {
    return String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Word-boundary intent detection (so "laptop" never triggers "top", etc.)
function wordBoundaryIncludes(text, words) {
    if (!text) return false;
    const re = new RegExp(`\\b(?:${words.map(escapeRe).join('|')})\\b`, 'i');
    return re.test(text);
}

const TYPE_PLURAL_RE = (terms) => new RegExp(`\\b(?:${terms.map(escapeRe).join('|')})(?:s|es)?\\b`, 'i');

// Detect which product types the text refers to ("watches" → watch, "earbuds" → headphones)
function detectProductTypes(text) {
    const t = String(text || '').toLowerCase();
    const matched = [];
    for (const [base, syns] of Object.entries(SYNONYMS)) {
        if (TYPE_PLURAL_RE([base, ...syns]).test(t)) matched.push(base);
    }
    return matched;
}

// ─────────────────────────────────────────────────────────────
// QUERY ANALYZER — extracts hard constraints locally (regex NLP).
// Runs before the AI call so the AI never has to guess numbers.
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
        wantsCheap: wordBoundaryIncludes(q, CHEAP_WORDS),
        wantsPremium: wordBoundaryIncludes(q, PREMIUM_WORDS),
        wantsBestRated: wordBoundaryIncludes(q, QUALITY_WORDS),
        wantsLatest: wordBoundaryIncludes(q, NEWNESS_WORDS)
    };
}

// ─────────────────────────────────────────────────────────────
// CATALOG SUMMARY — compact catalog info for the AI (never the
// full product list, so the prompt stays small at any catalog size)
// ─────────────────────────────────────────────────────────────
function buildCatalogSummary(products) {
    const categories = [...new Set((products || []).map(p => p.category).filter(Boolean))];
    const brands = [...new Set((products || []).map(p => p.brand).filter(Boolean))];
    const prices = (products || []).map(p => parseFloat(p.price)).filter(v => !isNaN(v));
    return {
        total: (products || []).length,
        categories,
        brands,
        minPrice: prices.length ? Math.min(...prices) : null,
        maxPrice: prices.length ? Math.max(...prices) : null
    };
}

// ─────────────────────────────────────────────────────────────
// STEP 1 — AI FORMS THE SEARCH QUERY (structured spec)
// ─────────────────────────────────────────────────────────────
function buildSearchSpecPrompt(query, summary, analysis) {
    return `You are the query-formulation engine of ShopVerse, an e-commerce search system.

USER QUERY: "${query}"

CATALOG SUMMARY (the only products we sell):
${JSON.stringify(summary, null, 2)}

ALREADY-EXTRACTED HARD CONSTRAINTS (authoritative — keep them, never contradict them):
${JSON.stringify({
        minPrice: analysis.minPrice,
        maxPrice: analysis.maxPrice,
        negations: analysis.negations,
        startsWithLetter: analysis.startsWithLetter,
        endsWithLetter: analysis.endsWithLetter,
        nameContains: analysis.nameContains
    }, null, 2)}

Respond with ONLY a JSON object (no markdown, no explanations):
{
  "keywords": ["..."],
  "category": "..." or null,
  "brand": "..." or null,
  "minPrice": number or null,
  "maxPrice": number or null,
  "sort": "relevance" or "price_asc" or "price_desc" or "rating_desc" or "newest"
}

RULES:
- keywords: 0-6 important search words in English — product names, features, specs, use-cases (e.g. "noise cancelling", "gaming", "wireless", "leather"). Never include numbers or currency in keywords.
- category: pick EXACTLY one of the catalog categories if the user means a product type ("mobiles" -> "mobile", "clothes" -> the clothing category). Otherwise null.
- brand: pick EXACTLY one catalog brand if the user names a brand (fix typos like "samsng" -> "Samsung", "aple" -> "Apple"). Otherwise null.
- minPrice/maxPrice: only from the user's own words. Null if not mentioned. Never invent budget numbers.
- sort: "price_asc" for cheap/affordable/budget intent, "rating_desc" for best/top-rated/popular/premium/branded intent, "price_desc" for explicitly expensive/pricey queries, "newest" for latest/new. Otherwise "relevance".
- If the user mentions a product the catalog does not have, return empty/null fields rather than inventing them.
- The response must be valid JSON and nothing else.`;
}

function parseSearchSpec(text, summary) {
    const spec = { keywords: [], category: null, brand: null, minPrice: null, maxPrice: null, sort: null };
    if (!text) return spec;

    const cleaned = String(text).replace(/```(?:json)?/gi, '').trim();
    let obj = null;
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) { try { obj = JSON.parse(objMatch[0]); } catch (_) { /* ignore */ } }
    if (!obj) { try { obj = JSON.parse(cleaned); } catch (_) { /* ignore */ } }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return spec;

    const normNum = (v) => {
        const n = parseFloat(v);
        return (isNaN(n) || n < 0) ? null : n;
    };
    spec.minPrice = normNum(obj.minPrice);
    spec.maxPrice = normNum(obj.maxPrice);
    spec.sort = ['relevance', 'price_asc', 'price_desc', 'rating_desc', 'newest'].includes(obj.sort) ? obj.sort : null;

    const STOP = new Set([
        'the', 'a', 'an', 'in', 'on', 'at', 'for', 'with', 'and', 'or', 'but', 'of',
        'show', 'me', 'find', 'give', 'list', 'some', 'any', 'please', 'want', 'need',
        'under', 'over', 'below', 'above', 'than', 'between', 'price', 'best', 'top',
        'cheap', 'affordable', 'budget', 'premium', 'expensive', 'good', 'nice', 'new',
        'latest', 'all', 'products', 'product', 'buy', 'get', 'looking', 'phone', 'phones'
    ]);
    if (Array.isArray(obj.keywords)) {
        spec.keywords = obj.keywords
            .map(k => String(k).trim().toLowerCase().replace(/\s+/g, ' '))
            .filter(k => k.length >= 2 && !STOP.has(k))
            .slice(0, 6);
    }

    const cat = obj.category ? String(obj.category).trim() : '';
    if (cat && summary?.categories?.length) {
        const exact = summary.categories.find(c => c.toLowerCase() === cat.toLowerCase());
        const fuzzy = summary.categories.find(c => c.toLowerCase().includes(cat.toLowerCase()) || cat.toLowerCase().includes(c.toLowerCase()));
        spec.category = exact || fuzzy || null;
    }

    const br = obj.brand ? String(obj.brand).trim() : '';
    if (br && summary?.brands?.length) {
        const exact = summary.brands.find(b => b.toLowerCase() === br.toLowerCase());
        spec.brand = exact || null;
    }

    return spec;
}

// ─────────────────────────────────────────────────────────────
// STEP 2 — DETERMINISTIC SEARCH over the full catalog
// ─────────────────────────────────────────────────────────────
const STOPWORDS = new Set([
    'the', 'a', 'an', 'in', 'on', 'at', 'for', 'with', 'and', 'or', 'but', 'of',
    'find', 'show', 'list', 'me', 'range', 'price', 'between', 'to', 'from',
    'is', 'are', 'under', 'over', 'within', 'below', 'above', 'than', 'want',
    'latest', 'new', 'best', 'top', 'most', 'some', 'any', 'please', 'give', 'get',
    'looking', 'something', 'anything', 'nice', 'good', 'buy', 'purchase', 'need', 'all',
    'products', 'product'
]);

function conservativeFuzzy(word, term) {
    if (word.length < 5 || term.length < 5) return false;
    if (Math.abs(word.length - term.length) > 1) return false;
    // Require a shared 3-character prefix so "athletic" never matches "watches"
    if (!word.startsWith(term.slice(0, 3)) && !term.startsWith(word.slice(0, 3))) return false;
    return levenshtein(word, term) <= 1;
}

function levenshtein(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 1) return 2;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        for (let j = 1; j <= b.length; j++) {
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        prev = cur;
    }
    return prev[b.length];
}

function applyHardFilters(candidates, { minPrice, maxPrice, negations, startsWithLetter, endsWithLetter, nameContains, brand }) {
    return candidates.filter(p => {
        const price = parseFloat(p.price);
        if (minPrice != null && (isNaN(price) || price < minPrice)) return false;
        if (maxPrice != null && (isNaN(price) || price > maxPrice)) return false;

        const text = `${p.name} ${p.brand || ''} ${p.description || ''} ${p.category || ''}`.toLowerCase();
        if (negations && negations.some(neg => neg && text.includes(neg))) return false;

        const name = (p.name || '').toLowerCase();
        if (startsWithLetter && !name.startsWith(startsWithLetter)) return false;
        if (endsWithLetter && !name.endsWith(endsWithLetter)) return false;
        if (nameContains && !name.includes(nameContains)) return false;

        if (brand && p.brand && p.brand.toLowerCase() !== brand.toLowerCase()) return false;
        return true;
    });
}

/**
 * Core engine: turn query + analysis (+ optional AI spec) into ranked product ids.
 * Always runs against the FULL product list passed in (never a pre-truncated slice).
 */
function executeSearch(query, products, analysis = null, spec = {}) {
    const a = analysis || analyzeQuery(query);
    const q = String(query || '').toLowerCase();
    const list = Array.isArray(products) ? products : [];

    // ── Merge constraints: local analysis (authoritative for numbers) + AI spec
    let minPrice = a.minPrice, maxPrice = a.maxPrice;
    if (minPrice == null) minPrice = spec.minPrice ?? null;
    if (maxPrice == null) maxPrice = spec.maxPrice ?? null;
    const brand = spec.brand || null;
    const sort = spec.sort || null;
    const negations = a.negations || [];

    // ── Keyword set: raw query words + AI keywords + type synonyms
    const rawKeywords = q.split(/\s+/)
        .filter(w => w.length > 1)
        .filter(w => !STOPWORDS.has(w))
        .filter(w => !/^\d/.test(w))
        .filter(w => !/^(rs\.?|₹|\$|usd|inr|k|thousand|lakh)$/i.test(w));
    const expanded = new Set(rawKeywords);
    const allTerms = [...rawKeywords, ...(spec.keywords || [])];
    for (const k of allTerms) {
        expanded.add(k);
        for (const [base, syns] of Object.entries(SYNONYMS)) {
            if (TYPE_PLURAL_RE([base, ...syns]).test(k)) {
                expanded.add(base);
                syns.forEach(s => expanded.add(s));
            }
        }
    }
    const keywords = [...expanded];
    console.log('🔎 Search keywords:', keywords);

    // ── Product type detection (from query + AI keywords)
    const matchedTypes = detectProductTypes(`${q} ${(spec.keywords || []).join(' ')}`);
    const aiCategory = spec.category || null;
    const aiCategoryBase = aiCategory
        ? Object.keys(SYNONYMS).find(base => base.toLowerCase() === aiCategory.toLowerCase())
        : null;
    if (aiCategoryBase) {
        // The AI's structured category is the authoritative type signal — prefer
        // it over keyword-derived guesses (e.g. "audio" would otherwise map to
        // "speaker" when the user actually means headphones).
        matchedTypes.length = 0;
        matchedTypes.push(aiCategoryBase);
        console.log('🔎 AI category → type:', aiCategoryBase);
    }
    const hasProductTypeIntent = matchedTypes.length > 0;
    const typeTerms = matchedTypes.flatMap(base => [base, ...SYNONYMS[base]]);
    const typeRegex = hasProductTypeIntent ? TYPE_PLURAL_RE(typeTerms) : null;
    console.log('🔎 Product types:', matchedTypes, '| AI spec:', JSON.stringify(spec));

    // Candidate pool restricted to the requested type when one is detected
    let candidates = list;
    if (typeRegex) {
        candidates = list.filter(p => {
            const text = `${p.name} ${p.description || ''} ${p.brand || ''} ${p.category || ''}`.toLowerCase();
            return typeRegex.test(text);
        });
    }
    // AI category that isn't a synonym-base (e.g. "mobile", "men's clothing") is
    // applied as a literal category-name filter; never over-filter to empty.
    if (aiCategory && !aiCategoryBase) {
        const catCandidates = candidates.filter(p => (p.category || '').toLowerCase().includes(aiCategory.toLowerCase()));
        if (catCandidates.length > 0) candidates = catCandidates;
    }
    if (hasProductTypeIntent && candidates.length === 0) {
        console.log('🔎 No products of the requested type — empty result');
        return { results: [], relaxedPrice: false };
    }

    // ── Brand mentions in the query (e.g. "samsung phones" → Samsung boost)
    const knownBrands = [...new Set(list.map(p => p.brand).filter(Boolean))];
    const brandMentions = knownBrands.filter(b => b.length >= 3 && q.includes(b.toLowerCase()));
    const effectiveBrand = brand || (brandMentions.length ? brandMentions[0] : null);

    // ── Hard filters (price, negations, name constraints).
    //    NOTE: the brand is deliberately NOT a hard filter — a brand query
    //    must return every matching product (the brand's products ranked
    //    first), not just the one or two items that brand happens to stock.
    let filtered = applyHardFilters(candidates, {
        minPrice, maxPrice, negations,
        startsWithLetter: a.startsWithLetter,
        endsWithLetter: a.endsWithLetter,
        nameContains: a.nameContains
    });

    // Price relaxation: "phones under 500" with nothing that cheap → return the
    // closest matches and tell the user via the AI response.
    let relaxedPrice = false;
    if (filtered.length === 0 && (minPrice != null || maxPrice != null)) {
        filtered = applyHardFilters(candidates, {
            minPrice: null, maxPrice: null, negations,
            startsWithLetter: a.startsWithLetter,
            endsWithLetter: a.endsWithLetter,
            nameContains: a.nameContains
        });
        // Drop the relaxed bounds so later steps (budget rule, etc.) operate on
        // the same relaxed view.
        minPrice = null;
        maxPrice = null;
        relaxedPrice = true;
    }
    if (filtered.length === 0) {
        console.log('🔎 Nothing passed the filters — empty result');
        return { results: [], relaxedPrice };
    }

    // ── Budget / premium intent without an explicit price:
    //    A budget search must NEVER collapse to a single product — return ALL
    //    matching products sorted ascending (cheapest first) so the user sees
    //    every affordable option in order. Explicit "under ₹X" filters still
    //    apply strictly above.
    const explicitPrice = minPrice != null || maxPrice != null;
    let budgetMode = null;
    if (!explicitPrice && a.wantsCheap) {
        budgetMode = 'cheap';
        console.log('💰 Budget intent — returning all matches cheapest-first');
    } else if (!explicitPrice && a.wantsPremium) {
        budgetMode = 'premium';
        console.log('💰 Premium intent — returning all matches priciest-first');
    }

    // ── Relevance scoring
    const maxPriceGlobal = Math.max(...list.map(p => parseFloat(p.price) || 0), 1);
    const scored = filtered.map(p => {
        let score = 0;
        const text = `${p.name} ${p.description || ''} ${p.brand || ''} ${p.category || ''}`.toLowerCase();
        const words = text.split(/[\s,.\-/]+/).filter(w => w.length > 0);

        for (const term of keywords) {
            const t = term.toLowerCase();
            let hit = false;
            for (const w of words) {
                if (w === t) { hit = true; break; }
                // Word contains the term: "smartphone" contains "phone"
                // (term must be ≥3 chars so 2-char terms like "ac"/"tv" can't
                // accidentally match "backpack"/"street" etc.)
                if (t.length >= 3 && w.includes(t)) { hit = true; break; }
                // Term contains the word: "earphones" contains "ear" — only
                // allow this for meaningful words (≥4 chars) so a 3-letter word
                // like "ear" can't match every audio term.
                if (w.length >= 4 && t.includes(w)) { hit = true; break; }
                if (conservativeFuzzy(w, t)) { hit = true; break; }
            }
            if (hit) score += 10;
        }

        // Explicit brand in the query → big boost so "samsung phones" ranks Samsung first
        if (effectiveBrand && p.brand && p.brand.toLowerCase() === effectiveBrand.toLowerCase()) {
            score += 50;
        }
        // Quality intent → rating boost
        if (a.wantsBestRated && p.rating) score += parseFloat(p.rating) * 8;
        // Affordability/premium intent boosts relative price position
        if (a.wantsCheap && p.price) score += ((maxPriceGlobal - parseFloat(p.price)) / maxPriceGlobal) * 30;
        if (a.wantsPremium && p.price) score += (parseFloat(p.price) / maxPriceGlobal) * 30;
        // Prefer in-stock items
        if (p.stock !== undefined && parseInt(p.stock) <= 0) score *= 0.3;

        return { p, score };
    });

    // ── Honest empty handling for gibberish / unmatched keyword queries.
    //    "best rated products" (intent, no keyword hits) still returns top-rated
    //    items, and "show me all products" (no keywords left) browses the catalog,
    //    but a query like "asdfgh zzz" should return nothing rather than
    //    surfacing random top-rated products.
    const hasAnyIntent =
        hasProductTypeIntent || !!effectiveBrand || minPrice != null || maxPrice != null ||
        a.wantsCheap || a.wantsPremium || a.wantsBestRated || a.wantsLatest ||
        negations.length > 0 || !!a.startsWithLetter || !!a.endsWithLetter || !!a.nameContains;
    if (rawKeywords.length > 0 && !hasAnyIntent && scored.every(s => s.score === 0)) {
        console.log('🔎 No keyword matched and no intent detected — empty result');
        return { results: [], relaxedPrice };
    }

    // ── Ordering
    // Shared "descending quality" comparator: best-rated first, then highest
    // price, then best feature/spec match (the user's preferred order for
    // premium/branded/brand queries).
    const byBestRatedThenPrice = (x, y) =>
        (parseFloat(y.p.rating) || 0) - (parseFloat(x.p.rating) || 0) ||
        (parseFloat(y.p.price) || 0) - (parseFloat(x.p.price) || 0) ||
        (y.score - x.score);
    // Brand-first wrapper used by both premium and brand branches so a query
    // like "premium samsung phones" still ranks Samsung above every other phone.
    const byBrandThenBestRated = (x, y) => {
        const xb = effectiveBrand && x.p.brand && x.p.brand.toLowerCase() === effectiveBrand.toLowerCase() ? 1 : 0;
        const yb = effectiveBrand && y.p.brand && y.p.brand.toLowerCase() === effectiveBrand.toLowerCase() ? 1 : 0;
        if (xb !== yb) return yb - xb;
        return byBestRatedThenPrice(x, y);
    };

    if (budgetMode === 'cheap') {
        scored.sort((x, y) => (parseFloat(x.p.price) || 0) - (parseFloat(y.p.price) || 0) || ((y.p.rating || 0) - (x.p.rating || 0)));
    } else if (budgetMode === 'premium') {
        // Premium/branded searches: DESCENDING order — brand's products first
        // (when a brand is named), then best-rated → highest-price → features.
        scored.sort(byBrandThenBestRated);
    } else if (effectiveBrand) {
        // Brand query: the brand's products rank first, then every other
        // matching product — best-rated first, then highest price, then best
        // feature/spec match.
        scored.sort(byBrandThenBestRated);
    } else if (sort === 'price_asc' || (a.wantsCheap && explicitPrice)) {
        scored.sort((x, y) => (parseFloat(x.p.price) || 0) - (parseFloat(y.p.price) || 0) || (y.score - x.score));
    } else if (sort === 'price_desc' || a.wantsPremium) {
        scored.sort((x, y) => (parseFloat(y.p.price) || 0) - (parseFloat(x.p.price) || 0) || (y.score - x.score));
    } else if (sort === 'rating_desc') {
        scored.sort((x, y) => (parseFloat(y.p.rating) || 0) - (parseFloat(x.p.rating) || 0) || (y.score - x.score));
    } else if (sort === 'newest') {
        scored.sort((x, y) => new Date(y.p.createdAt || 0) - new Date(x.p.createdAt || 0) || (y.score - x.score));
    } else {
        scored.sort((x, y) => (y.score - x.score) ||
            (parseFloat(y.p.rating) || 0) - (parseFloat(x.p.rating) || 0) ||
            (parseFloat(x.p.price) || 0) - (parseFloat(y.p.price) || 0));
    }

    const results = scored.slice(0, 10).map(s => s.p);
    console.log('✅ Final results:', results.map(p => `#${p.id} ${p.name} (₹${p.price})`));
    console.log('📊 Scores:', scored.map(s => `#${s.p.id} score=${Math.round(s.score * 100) / 100} rating=${s.p.rating}`).join(' | '));
    return { results, relaxedPrice };
}

// ─────────────────────────────────────────────────────────────
// STEP 3 — AI WRITES THE BEST RESPONSE (with local fallback)
// ─────────────────────────────────────────────────────────────
function buildResponsePrompt(query, results, relaxedPrice) {
    const top = results.slice(0, 8).map(p => ({
        name: p.name,
        brand: p.brand || 'Unknown',
        price: Number(p.price),
        rating: Number(p.rating) || 0,
        stock: parseInt(p.stock) || 0,
        category: p.category || 'Uncategorized'
    }));

    return `You are **ShopVerse AI**, a friendly shopping assistant.

USER QUERY: "${query}"

TOP MATCHED PRODUCTS FROM OUR CATALOG:
${JSON.stringify(top, null, 2)}

${relaxedPrice ? 'NOTE: nothing matched the user\'s exact budget, so the products above are the closest/most affordable alternatives. Say this politely.' : ''}

Write a short, friendly reply (2-4 sentences):
- Summarize the matches: mention 2-3 specific product names with their exact prices and ratings.
- If the list is empty, politely say no exact match was found and suggest what IS available or how to adjust the search.
- Use a short bulleted list of the best 2-4 products if helpful.
- Respond in the SAME LANGUAGE as the user query (English, Hindi or Hinglish).
- Never invent products or prices. Never use tables. Keep it concise and warm.`;

}

function fallbackResponse(query, results, relaxedPrice) {
    if (!results || results.length === 0) {
        return `😕 I couldn't find any products matching "${query}". Try different keywords, a different budget, or browse the full catalog! 🛍️`;
    }
    const head = relaxedPrice
        ? `Nothing matched your exact budget, so here are the closest options:`
        : `Here's what I found for you:`;
    const lines = results.slice(0, 5).map(p =>
        `• **${p.name}** — ₹${Number(p.price).toFixed(2)}${p.rating ? ` (★ ${Number(p.rating).toFixed(1)})` : ''}`
    );
    return `${head}\n\n${lines.join('\n')}`;
}

// ─────────────────────────────────────────────────────────────
// MAIN SERVICE
// ─────────────────────────────────────────────────────────────
const aiSearchService = {

    /**
     * Full AI search pipeline:
     *   1. AI forms a structured search query (keywords/category/brand/price/sort)
     *   2. A deterministic engine searches the full catalog using that spec
     *   3. AI writes a natural-language "best response" (templated if AI is down)
     * Returns { ids, response, relaxedPrice }.
     */
    async intelligentSearch(query, products) {
        const analysis = analyzeQuery(query);
        console.log('🔍 Query Analysis:', JSON.stringify(analysis, null, 2));

        const chain = buildModelChain();
        const summary = buildCatalogSummary(products);
        let spec = {};

        // ── Step 1: AI forms the query
        if (chain.length > 0) {
            const prompt = buildSearchSpecPrompt(query, summary, analysis);
            const messages = [
                {
                    role: 'system',
                    content: 'You are a precise query-formulation engine. Respond with only valid JSON and nothing else.'
                },
                { role: 'user', content: prompt }
            ];
            for (const { provider, model } of chain) {
                try {
                    console.log(`🧠 AI forming query via ${provider.name}/${model}`);
                    const text = await withTimeout(completeChat(provider, model, messages, {
                        temperature: 0.1,
                        maxTokens: 250
                    }));
                    const parsed = parseSearchSpec(text, summary);
                    if (parsed.keywords.length > 0 || parsed.category || parsed.brand ||
                        parsed.minPrice != null || parsed.maxPrice != null || parsed.sort) {
                        spec = parsed;
                        console.log('✅ AI search spec:', JSON.stringify(spec));
                        break;
                    }
                    console.log('⚠️ AI spec empty — trying next model');
                } catch (error) {
                    console.error(`❌ ${provider.name}/${model} spec failed:`, error.message);
                }
            }
        } else {
            console.log('⚠️ No AI API keys configured — using local NLP only');
        }

        // ── Step 2: deterministic search over the full catalog
        const { results, relaxedPrice } = executeSearch(query, products, analysis, spec);

        // ── Step 3: AI writes the best response
        let response = null;
        if (chain.length > 0) {
            const prompt = buildResponsePrompt(query, results, relaxedPrice);
            const messages = [
                {
                    role: 'system',
                    content: 'You are ShopVerse AI, a helpful e-commerce shopping assistant for the ShopVerse store.'
                },
                { role: 'user', content: prompt }
            ];
            for (const { provider, model } of chain) {
                try {
                    console.log(`💬 AI writing response via ${provider.name}/${model}`);
                    const text = await withTimeout(completeChat(provider, model, messages, {
                        temperature: 0.6,
                        maxTokens: 400
                    }));
                    if (text) {
                        response = text;
                        console.log('✅ AI response generated');
                        break;
                    }
                } catch (error) {
                    console.error(`❌ ${provider.name}/${model} response failed:`, error.message);
                }
            }
        }
        if (!response) response = fallbackResponse(query, results, relaxedPrice);

        return {
            ids: results.map(p => p.id),
            response,
            relaxedPrice
        };
    },

    /**
     * Pure local search (no AI) — used as a fallback and by tests.
     * Returns only the matched product ids, best match first.
     */
    fallbackSearch(query, products, analysis = null) {
        console.log('Running local fallback search for:', query);
        const { results } = executeSearch(query, products, analysis || null, {});
        return results.map(p => p.id);
    }
};

module.exports = aiSearchService;

// Exposed for tests/debugging
aiSearchService.analyzeQuery = analyzeQuery;
aiSearchService.executeSearch = executeSearch;
aiSearchService.buildCatalogSummary = buildCatalogSummary;
