// K-means clustering using ml-kmeans library

// Import ml-kmeans (will be loaded via require in Electron)
const { kmeans } = require('ml-kmeans');

/**
 * Sample data for K-means (to avoid processing millions of pixels)
 * @param {Float32Array|Array<number>} values - Input values
 * @param {number} maxSamples - Maximum number of samples
 * @returns {Array<number>} Sampled indices
 */
const sampleIndices = (values, maxSamples = 10000) => {
  if (values.length <= maxSamples) {
    return Array.from({ length: values.length }, (_, i) => i);
  }

  const step = Math.floor(values.length / maxSamples);
  const indices = [];
  for (let i = 0; i < values.length; i += step) {
    indices.push(i);
    if (indices.length >= maxSamples) break;
  }
  return indices;
};

/**
 * Quantize a 1D array using K-means
 * @param {Float32Array|Array<number>} values - Input values
 * @param {number} k - Number of clusters
 * @returns {Float32Array} Quantized values
 */
const quantize1D = (values, k) => {
  console.log('[K-means] Quantizing 1D data, length:', values.length, 'k:', k);

  // Sample data to avoid processing too many pixels
  const sampleIdx = sampleIndices(values, 10000);
  const sampledData = sampleIdx.map(i => [values[i]]);

  console.log('[K-means] Using', sampledData.length, 'samples');

  // Determine actual k (can't be more than unique values)
  const uniqueValues = new Set(sampledData.map(d => d[0]));
  const actualK = Math.min(k, uniqueValues.size);

  if (actualK === 0) {
    return new Float32Array(values.length);
  }

  console.log('[K-means] Running K-means with k =', actualK);
  // Run k-means clustering on sampled data
  const result = kmeans(sampledData, actualK, { initialization: 'kmeans++' });
  console.log('[K-means] K-means complete, applying to all pixels');

  // Apply centroids to all values
  const quantized = new Float32Array(values.length);
  for (let i = 0; i < values.length; i++) {
    // Find nearest centroid
    let minDist = Infinity;
    let nearestIdx = 0;
    for (let j = 0; j < result.centroids.length; j++) {
      const dist = Math.abs(values[i] - result.centroids[j][0]);
      if (dist < minDist) {
        minDist = dist;
        nearestIdx = j;
      }
    }
    quantized[i] = result.centroids[nearestIdx][0];
  }

  console.log('[K-means] Quantization complete');
  return quantized;
};

/**
 * Quantize 2D data (e.g., Cb and Cr together) using K-means
 * @param {Float32Array} channel1 - First channel
 * @param {Float32Array} channel2 - Second channel
 * @param {number} k - Number of clusters
 * @returns {Object} {channel1: Float32Array, channel2: Float32Array}
 */
const quantize2D = (channel1, channel2, k) => {
  console.log('[K-means] Quantizing 2D data, length:', channel1.length, 'k:', k);

  // Sample data to avoid processing too many pixels
  const sampleIdx = sampleIndices(channel1, 10000);
  const sampledData = sampleIdx.map(i => [channel1[i], channel2[i]]);

  console.log('[K-means] Using', sampledData.length, 'samples');

  // Determine actual k (can't be more than unique points)
  const uniquePoints = new Set(sampledData.map(d => JSON.stringify(d)));
  const actualK = Math.min(k, uniquePoints.size);

  if (actualK === 0) {
    return {
      channel1: new Float32Array(channel1.length),
      channel2: new Float32Array(channel2.length)
    };
  }

  console.log('[K-means] Running K-means with k =', actualK);
  // Run k-means clustering on sampled data
  const result = kmeans(sampledData, actualK, { initialization: 'kmeans++' });
  console.log('[K-means] K-means complete, applying to all pixels');

  // Apply centroids to all values
  const quantized1 = new Float32Array(channel1.length);
  const quantized2 = new Float32Array(channel2.length);

  for (let i = 0; i < channel1.length; i++) {
    // Find nearest centroid
    let minDist = Infinity;
    let nearestIdx = 0;
    for (let j = 0; j < result.centroids.length; j++) {
      const dist = Math.sqrt(
        Math.pow(channel1[i] - result.centroids[j][0], 2) +
        Math.pow(channel2[i] - result.centroids[j][1], 2)
      );
      if (dist < minDist) {
        minDist = dist;
        nearestIdx = j;
      }
    }
    quantized1[i] = result.centroids[nearestIdx][0];
    quantized2[i] = result.centroids[nearestIdx][1];
  }

  console.log('[K-means] Quantization complete');
  return { channel1: quantized1, channel2: quantized2 };
};

