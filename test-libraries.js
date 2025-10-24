// Quick test to verify all libraries are working correctly

console.log('Testing ml-kmeans...');
const { kmeans } = require('ml-kmeans');
const testData = [[1], [2], [3], [10], [11], [12]];
const result = kmeans(testData, 2, { initialization: 'kmeans++' });
console.log('✓ ml-kmeans working!');
console.log('  Clusters:', result.clusters);
console.log('  Centroids:', result.centroids);

console.log('\nTesting ndarray...');
const ndarray = require('ndarray');
const arr = ndarray(new Float32Array([1, 2, 3, 4]), [2, 2]);
console.log('✓ ndarray working!');
console.log('  Shape:', arr.shape);

console.log('\nTesting ndarray-gaussian-filter...');
const gaussianFilter = require('ndarray-gaussian-filter');
const inputArr = ndarray(new Float32Array([1, 2, 3, 4, 5, 6, 7, 8, 9]), [3, 3]);
const outputArr = ndarray(new Float32Array(9), [3, 3]);
gaussianFilter(outputArr, inputArr, 1.0);
console.log('✓ ndarray-gaussian-filter working!');
console.log('  Output:', Array.from(outputArr.data));

console.log('\n✅ All libraries are working correctly!');

