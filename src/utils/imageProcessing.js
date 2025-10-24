// Image processing utilities using functional programming principles

/**
 * Apply Sobel operator for edge detection
 * @param {Float32Array} gray - Grayscale image
 * @param {number} width - Image width
 * @param {number} height - Image height
 * @returns {Float32Array} Gradient magnitude
 */
const sobelGradient = (gray, width, height) => {
  const sobelX = [
    [-1, 0, 1],
    [-2, 0, 2],
    [-1, 0, 1]
  ];

  const sobelY = [
    [-1, -2, -1],
    [0, 0, 0],
    [1, 2, 1]
  ];

  const gradient = new Float32Array(width * height);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let gx = 0;
      let gy = 0;

      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = (y + ky) * width + (x + kx);
          const kernelIdx = (ky + 1) * 3 + (kx + 1);
          gx += gray[idx] * sobelX[ky + 1][kx + 1];
          gy += gray[idx] * sobelY[ky + 1][kx + 1];
        }
      }

      gradient[y * width + x] = Math.sqrt(gx * gx + gy * gy);
    }
  }

  return gradient;
};

/**
 * Calculate percentile of an array
 * @param {Float32Array|Array<number>} arr - Input array
 * @param {number} percentile - Percentile (0-100)
 * @returns {number} Percentile value
 */
const calculatePercentile = (arr, percentile) => {
  const sorted = Array.from(arr).sort((a, b) => a - b);
  const index = Math.floor((percentile / 100) * sorted.length);
  return sorted[Math.min(index, sorted.length - 1)];
};

/**
 * Create detail mask from gradient
 * @param {Float32Array} gradient - Gradient magnitude
 * @param {number} percentile - Detail percentile threshold
 * @returns {Float32Array} Detail mask (0-1)
 */
const createDetailMask = (gradient, percentile) => {
  const threshold = calculatePercentile(gradient, percentile);
  return Float32Array.from(gradient, g => g > threshold ? 1 : 0);
};

/**
 * Create a 1D Gaussian kernel
 * @param {number} size - Kernel size (must be odd)
 * @param {number} sigma - Gaussian sigma
 * @returns {Float32Array} Normalized Gaussian kernel
 */
const createGaussianKernel = (size, sigma) => {
  const kernel = new Float32Array(size);
  const center = Math.floor(size / 2);
  let sum = 0;

  for (let i = 0; i < size; i++) {
    const x = i - center;
    kernel[i] = Math.exp(-(x * x) / (2 * sigma * sigma));
    sum += kernel[i];
  }

  // Normalize
  for (let i = 0; i < size; i++) {
    kernel[i] /= sum;
  }

  return kernel;
};

/**
 * Apply 1D Gaussian blur horizontally
 * @param {Float32Array} input - Input channel
 * @param {number} width - Image width
 * @param {number} height - Image height
 * @param {Float32Array} kernel - Gaussian kernel
 * @returns {Float32Array} Blurred channel
 */
const gaussianBlurHorizontal = (input, width, height, kernel) => {
  const output = new Float32Array(width * height);
  const radius = Math.floor(kernel.length / 2);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let weightSum = 0;

      for (let k = 0; k < kernel.length; k++) {
        const px = x + k - radius;
        if (px >= 0 && px < width) {
          sum += input[y * width + px] * kernel[k];
          weightSum += kernel[k];
        }
      }

      output[y * width + x] = sum / weightSum;
    }
  }

  return output;
};

/**
 * Apply 1D Gaussian blur vertically
 * @param {Float32Array} input - Input channel
 * @param {number} width - Image width
 * @param {number} height - Image height
 * @param {Float32Array} kernel - Gaussian kernel
 * @returns {Float32Array} Blurred channel
 */
const gaussianBlurVertical = (input, width, height, kernel) => {
  const output = new Float32Array(width * height);
  const radius = Math.floor(kernel.length / 2);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let weightSum = 0;

      for (let k = 0; k < kernel.length; k++) {
        const py = y + k - radius;
        if (py >= 0 && py < height) {
          sum += input[py * width + x] * kernel[k];
          weightSum += kernel[k];
        }
      }

      output[y * width + x] = sum / weightSum;
    }
  }

  return output;
};

/**
 * Apply Gaussian blur to a channel using separable convolution
 * @param {Float32Array} channel - Input channel
 * @param {number} width - Image width
 * @param {number} height - Image height
 * @param {number} kernelSize - Kernel size (must be odd)
 * @param {number} sigma - Gaussian sigma
 * @returns {Float32Array} Blurred channel
 */
const gaussianBlur = (channel, width, height, kernelSize = 5, sigma = 1.0) => {
  // Create Gaussian kernel
  const kernel = createGaussianKernel(kernelSize, sigma);

  // Apply separable convolution (horizontal then vertical)
  const temp = gaussianBlurHorizontal(channel, width, height, kernel);
  const result = gaussianBlurVertical(temp, width, height, kernel);

  return result;
};

/**
 * Add Gaussian noise to a channel
 * @param {Float32Array} channel - Input channel
 * @param {number} strength - Noise strength (standard deviation)
 * @param {Float32Array} mask - Optional mask (0-1) to control where noise is applied
 * @returns {Float32Array} Channel with noise
 */
const addGaussianNoise = (channel, strength, mask = null) => {
  const noisy = new Float32Array(channel.length);
  
  for (let i = 0; i < channel.length; i++) {
    // Box-Muller transform for Gaussian noise
    const u1 = Math.random();
    const u2 = Math.random();
    const noise = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * strength;
    
    const maskValue = mask ? (1 - mask[i]) : 1;
    noisy[i] = channel[i] + noise * maskValue;
  }
  
  return noisy;
};

/**
 * Blend two channels based on a mask
 * @param {Float32Array} channel1 - First channel
 * @param {Float32Array} channel2 - Second channel
 * @param {Float32Array} mask - Blend mask (0 = channel1, 1 = channel2)
 * @returns {Float32Array} Blended channel
 */
const blendChannels = (channel1, channel2, mask) => {
  const blended = new Float32Array(channel1.length);
  
  for (let i = 0; i < channel1.length; i++) {
    blended[i] = channel1[i] * (1 - mask[i]) + channel2[i] * mask[i];
  }
  
  return blended;
};

/**
 * Clamp array values to a range
 * @param {Float32Array} arr - Input array
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {Float32Array} Clamped array
 */
const clampArray = (arr, min, max) => {
  return Float32Array.from(arr, v => Math.max(min, Math.min(max, v)));
};

/**
 * Invert a mask (1 - mask)
 * @param {Float32Array} mask - Input mask
 * @returns {Float32Array} Inverted mask
 */
const invertMask = (mask) => {
  return Float32Array.from(mask, v => 1 - v);
};

