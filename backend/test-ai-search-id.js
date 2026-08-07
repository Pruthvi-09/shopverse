// Verify the AI search ID-matching fix (mirrors the FIXED logic)
const products = [
  { id: 1, name: 'iPhone 15' },
  { id: 2, name: 'Galaxy S24' },
  { id: 3, name: 'Pixel 8' }
];

// FIXED parser behavior (Number normalization added in gemini.service.js)
function parseProductIdsFixed(text, products) {
  if (!text) return [];
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  let ids = [];
  const arrMatch = cleaned.match(/\[[\d,\s"']*\]/);
  if (arrMatch) {
    try { ids = JSON.parse(arrMatch[0].replace(/'/g, '"')); } catch (_) { }
  }
  if (ids.length === 0) {
    try {
      const obj = JSON.parse(cleaned);
      if (Array.isArray(obj)) ids = obj;
      else if (Array.isArray(obj.ids)) ids = obj.ids;
      else if (Array.isArray(obj.productIds)) ids = obj.productIds;
    } catch (_) { }
  }
  const validIds = new Set(products.map(p => String(p.id)));
  return ids
    .map(id => (typeof id === 'string' ? id.trim() : id))
    .filter(id => validIds.has(String(id)))
    .map(id => Number(id))  // ← FIX
    .slice(0, 10);
}

// FIXED controller matching (String comparison)
function controllerMatchFixed(ids, products) {
  return ids.map((id) => products.find(p => String(p.id) === String(id))).filter(p => p !== undefined);
}

const cases = {
  'numbers [2,1]': '[2, 1]',
  'quoted strings ["2","1"]': '["2", "1"]',
  'mixed ["2",1]': '["2", 1]',
  'object {"productIds":[3,2]}': '{"productIds": [3, 2]}',
  'code-fenced': '```json\n[3, 1]\n```',
};

let allPass = true;
for (const [name, raw] of Object.entries(cases)) {
  const ids = parseProductIdsFixed(raw, products);
  const matched = controllerMatchFixed(ids, products);
  const ok = matched.length > 0;
  if (!ok) allPass = false;
  console.log(`${ok ? '✅' : '❌'} ${name} -> ids=${JSON.stringify(ids)} matched=${matched.length} (${matched.map(p => p.name).join(', ') || 'EMPTY'})`);
}

// Also verify old (buggy) behavior for the quoted case to prove the regression
const oldIds = ['2', '1'];
const oldMatched = oldIds.map((id) => products.find(p => p.id === id)).filter(p => p !== undefined);
console.log(`\n(For reference — OLD code with quoted strings matched ${oldMatched.length} products)`);

console.log(allPass ? '\nALL CASES PASS ✅' : '\nSOME CASES FAIL ❌');
process.exit(allPass ? 0 : 1);
