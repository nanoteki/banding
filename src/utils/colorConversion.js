// Color conversion utilities using functional programming principles

/**
 * Convert RGB to YCbCr color space
 * @param {number} r - Red value (0-255)
 * @param {number} g - Green value (0-255)
 * @param {number} b - Blue value (0-255)
 * @returns {Array<number>} [Y, Cb, Cr] values
 */
const rgbToYCbCr = (r, g, b) => {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return [y, cb, cr];
};

/**
 * Convert YCbCr to RGB color space
 * @param {number} y - Y value
 * @param {cb} cb - Cb value
 * @param {cr} cr - Cr value
 * @returns {Array<number>} [R, G, B] values (0-255)
 */
const yCbCrToRgb = (y, cb, cr) => {
  const r = y + 1.402 * (cr - 128);
  const g = y - 0.344136 * (cb - 128) - 0.714136 * (cr - 128);
  const b = y + 1.772 * (cb - 128);
  return [
    Math.max(0, Math.min(255, Math.round(r))),
    Math.max(0, Math.min(255, Math.round(g))),
    Math.max(0, Math.min(255, Math.round(b)))
  ];
};

/**
 * Convert ImageData to YCbCr array
 * @param {ImageData} imageData - Input image data
 * @returns {Object} {width, height, y, cb, cr} - Separated YCbCr channels
 */
const imageDataToYCbCr = (imageData) => {
  const { width, height, data } = imageData;
  const pixelCount = width * height;
  
  const y = new Float32Array(pixelCount);
  const cb = new Float32Array(pixelCount);
  const cr = new Float32Array(pixelCount);
  
  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const [yVal, cbVal, crVal] = rgbToYCbCr(data[idx], data[idx + 1], data[idx + 2]);
    y[i] = yVal;
    cb[i] = cbVal;
    cr[i] = crVal;
  }
  
  return { width, height, y, cb, cr };
};

/**
 * Convert YCbCr arrays back to ImageData
 * @param {Object} ycbcr - {width, height, y, cb, cr}
 * @returns {ImageData} - Output image data
 */
const yCbCrToImageData = (ycbcr) => {
  const { width, height, y, cb, cr } = ycbcr;
  const imageData = new ImageData(width, height);
  const pixelCount = width * height;
  
  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const [r, g, b] = yCbCrToRgb(y[i], cb[i], cr[i]);
    imageData.data[idx] = r;
    imageData.data[idx + 1] = g;
    imageData.data[idx + 2] = b;
    imageData.data[idx + 3] = 255;
  }
  
  return imageData;
};

/**
 * Convert RGB to grayscale
 * @param {number} r - Red value
 * @param {number} g - Green value
 * @param {number} b - Blue value
 * @returns {number} Grayscale value
 */
const rgbToGray = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

/**
 * Extract grayscale channel from ImageData
 * @param {ImageData} imageData - Input image data
 * @returns {Float32Array} Grayscale values
 */
const imageDataToGray = (imageData) => {
  const { width, height, data } = imageData;
  const pixelCount = width * height;
  const gray = new Float32Array(pixelCount);
  
  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    gray[i] = rgbToGray(data[idx], data[idx + 1], data[idx + 2]);
  }
  
  return gray;
};

