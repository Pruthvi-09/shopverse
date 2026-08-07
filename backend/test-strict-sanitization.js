const { completeSanitize } = require('./middleware/validatorSanitizers');

console.log('🧪 Testing STRICT Sanitization\n');

const tests = [
    {
        input: '<script>alert("Hacked!")</script>',
        description: 'Script with alert'
    },
    {
        input: 'Nike Shoes alert("xss")',
        description: 'Product name with alert'
    },
    {
        input: 'console.log("data")',
        description: 'Console log'
    },
    {
        input: 'Normal Product Name',
        description: 'Clean text'
    },
    {
        input: 'Price (50% off)',
        description: 'Text with parentheses'
    },
    {
        input: '<script>alert("test")</script>Good Product',
        description: 'Mixed content'
    }
];

tests.forEach(test => {
    const result = completeSanitize(test.input);
    console.log(`Input:  "${test.input}"`);
    console.log(`Output: "${result}"`);
    console.log(`Description: ${test.description}`);
    console.log('---');
});
