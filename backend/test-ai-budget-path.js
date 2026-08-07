// End-to-end simulation of the AI path in intelligentSearch for a budget query.
// We can't call the real API, so we replicate the exact post-processing logic
// (which is what the fix changed) with a mocked AI response returning flagships.
const products = [
  { id: 1, name: 'iPhone 18 Pro Max', brand: 'Apple', category: 'Smartphones', price: 134900, rating: 4.8, stock: 5, description: 'Flagship phone' },
  { id: 2, name: 'OnePlus 12', brand: 'OnePlus', category: 'Smartphones', price: 64999, rating: 4.3, stock: 8, description: 'Flagship phone' },
  { id: 3, name: 'Samsung Galaxy S24 Ultra', brand: 'Samsung', category: 'Smartphones', price: 119999, rating: 4.5, stock: 3, description: 'Flagship phone' },
  { id: 4, name: 'Redmi 12', brand: 'Xiaomi', category: 'Smartphones', price: 10999, rating: 4.1, stock: 20, description: 'Budget phone' },
  { id: 5, name: 'Galaxy A15', brand: 'Samsung', category: 'Smartphones', price: 14999, rating: 4.0, stock: 15, description: 'Affordable phone' },
];

// Same analyzeQuery + applyImplicitPriceBounds logic from gemini.service.js
const CHEAP_WORDS = ['cheap', 'affordable', 'budget', 'low price', 'inexpensive', 'economical', 'value', 'sasta'];
function analyzeQuery(query) {
  const q = query.toLowerCase();
  return { minPrice: null, maxPrice: null, negations: [], startsWithLetter: null, endsWithLetter: null, nameContains: null,
    wantsCheap: CHEAP_WORDS.some(w => q.includes(w)), wantsPremium: false, wantsBestRated: false, wantsLatest: false, needsWebSearch: false };
}
function applyImplicitPriceBounds(a, prods) {
  if (a.wantsCheap && a.maxPrice == null) {
    const prices = prods.map(p => parseFloat(p.price)).filter(v => !isNaN(v));
    if (prices.length) { const s = [...prices].sort((x, y) => x - y); a.maxPrice = s[Math.floor((s.length - 1) / 2)]; }
  }
}
function parseProductIds(text, products) {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  let ids = [];
  const arrMatch = cleaned.match(/\[[\d,\s"']*\]/);
  if (arrMatch) { try { ids = JSON.parse(arrMatch[0].replace(/'/g, '"')); } catch (_) {} }
  const validIds = new Set(products.map(p => String(p.id)));
  return ids.map(id => (typeof id === 'string' ? id.trim() : id)).filter(id => validIds.has(String(id))).map(id => Number(id)).slice(0, 10);
}

// ── THE FIXED POST-PROCESSING (mirrors intelligentSearch) ──
const query = 'budget friendly phone';
const analysis = analyzeQuery(query);
console.log('Analysis:', JSON.stringify(analysis));

// Simulate: AI (GPT) sees "budget" but returns flagship phones
const mockAiText = '[1, 2, 3]'; // iPhone 18, OnePlus 12, S24 Ultra
const productIds = parseProductIds(mockAiText, products);
const byId = new Map(products.map(p => [String(p.id), p]));
let picked = productIds.map(id => byId.get(String(id))).filter(Boolean);

const hasPriceIntent = analysis.wantsCheap || analysis.wantsPremium || analysis.minPrice != null || analysis.maxPrice != null;
let finalIds;
let bounds = { ...analysis }; // declared outside so it's visible below
if (hasPriceIntent) {
  // FIXED: bounds applied to a COPY — analysis stays pristine for fallback
  bounds = { ...analysis };
  applyImplicitPriceBounds(bounds, products);
  picked = picked.filter(p => {
    const price = parseFloat(p.price);
    if (bounds.minPrice != null && (isNaN(price) || price < bounds.minPrice)) return false;
    if (bounds.maxPrice != null && (isNaN(price) || price > bounds.maxPrice)) return false;
    return true;
  });
  if (analysis.wantsCheap) picked.sort((a, b) => (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0));
  else if (analysis.wantsPremium) picked.sort((a, b) => (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0));
  finalIds = picked.length ? picked.map(p => p.id) : null; // null = would fall back to fallbackSearch
} else {
  finalIds = productIds;
}

// Verify analysis was NOT polluted by the bounds computation
console.log('analysis.maxPrice after AI-path (must stay null):', analysis.maxPrice);

const cap = bounds.maxPrice;
let keptNames = finalIds === null ? [] : finalIds.map(id => products.find(p => p.id === id).name);
let source = finalIds === null ? 'fallbackSearch (all AI picks out of budget)' : 'AI picks (within budget) kept';
console.log('Source:', source);
console.log('Kept:', keptNames.join(', ') || '(none — fallback engages)');
console.log('Budget cap:', cap);

// THE user's complaint: a "budget friendly phone" query must never surface
// ₹119,999 / ₹134,900 flagships. Everything above the cap must be excluded.
const resultIds = finalIds === null ? [1, 2, 3, 4, 5] /* fallback filters internally */ : finalIds;
const exceedsCap = resultIds.some(id => products.find(p => p.id === id).price > cap);
const sortedCheapFirst = finalIds !== null && finalIds.every((id, i, arr) => i === 0 || products.find(p => p.id === arr[i-1]).price <= products.find(p => p.id === id).price);
const noFlagships = finalIds === null || !finalIds.some(id => [134900, 119999].includes(products.find(p => p.id === id).price));

console.log('No result above budget cap:', !exceedsCap);
console.log('Sorted cheapest-first:', finalIds === null || sortedCheapFirst);
console.log('No ₹119,999+ flagship returned:', noFlagships);
console.log((!exceedsCap && (finalIds === null || sortedCheapFirst) && noFlagships) ? '✅ BUDGET INVARIANT HOLDS' : '❌ BROKEN');
