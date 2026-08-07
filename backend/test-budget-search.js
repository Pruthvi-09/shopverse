// Verify "budget friendly phone" returns cheapest-first using the real service
const svc = require('./util/gemini.service');

// Simulated catalog (mirrors the shape passed by aiSearch controller)
const products = [
  { id: 1, name: 'iPhone 18 Pro Max', brand: 'Apple', category: 'Smartphones', price: 134900, rating: 4.8, stock: 5, description: 'Flagship phone with titanium body and A19 chip' },
  { id: 2, name: 'OnePlus 12', brand: 'OnePlus', category: 'Smartphones', price: 64999, rating: 4.3, stock: 8, description: 'Flagship phone with Hasselblad camera' },
  { id: 3, name: 'Samsung Galaxy S24 Ultra', brand: 'Samsung', category: 'Smartphones', price: 119999, rating: 4.5, stock: 3, description: 'Flagship phone with S-Pen and 200MP camera' },
  { id: 4, name: 'Redmi 12', brand: 'Xiaomi', category: 'Smartphones', price: 10999, rating: 4.1, stock: 20, description: 'Budget phone with big battery' },
  { id: 5, name: 'Samsung Galaxy A15', brand: 'Samsung', category: 'Smartphones', price: 14999, rating: 4.0, stock: 15, description: 'Affordable phone with AMOLED display' },
  { id: 6, name: 'Moto G34', brand: 'Motorola', category: 'Smartphones', price: 12999, rating: 3.9, stock: 12, description: 'Budget 5G phone' },
  { id: 7, name: 'iPhone 13', brand: 'Apple', category: 'Smartphones', price: 55900, rating: 4.6, stock: 7, description: 'Older flagship phone' },
];

// Pass no analysis — the service runs its real analyzeQuery internally
const result = svc.fallbackSearch('budget friendly phone', products);
console.log('\nResult IDs in order:', result);

const names = result.map(id => {
  const p = products.find(x => x.id === id);
  return `${p.name} (₹${p.price})`;
});
console.log('Result order:', names.join(' -> '));

const prices = result.map(id => products.find(x => x.id === id).price);
const isAscending = prices.every((p, i) => i === 0 || p >= prices[i - 1]);
const multipleResults = result.length > 1;
const cheapestFirst = prices.length > 0 && prices[0] === Math.min(...prices);

console.log('\nprices:', prices);
console.log('sorted ascending (cheapest-first):', isAscending);
console.log('returns more than one product:', multipleResults);
console.log('cheapest product is first:', cheapestFirst);

if (!isAscending || !multipleResults || !cheapestFirst) {
  console.log('\n❌ BUDGET SEARCH STILL BROKEN');
  process.exit(1);
}
console.log('\n✅ BUDGET SEARCH FIXED — all products returned in ascending order, cheapest first');
