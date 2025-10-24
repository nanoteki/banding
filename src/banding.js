// Main banding algorithm using functional programming principles

/**
 * Apply banding artifact to an image
 * @param {ImageData} imageData - Input image data
 * @param {Object} params - Banding parameters
 * @returns {ImageData} Image with banding artifacts
 */
const addBandingArtifact = (imageData, params = {}) => {
  const {
    kLuma = 16,
    kChromaRatio = 0.5,
    detailPercentile = 35,
    maskBlurKernel = 5,
    lumaDitherStrength = 1.5,
    chromaDitherStrength = 0.8,
    postQuantBlurStrength = 0.5
  } = params;

  const { width, height } = imageData;
  console.log('[Banding] Starting with params:', params);

  // Step 1: Convert RGB to YCbCr
  console.log('[Banding] Step 1: Converting to YCbCr...');
  const ycbcr = imageDataToYCbCr(imageData);
  console.log('[Banding] YCbCr conversion complete');
  
  // Step 2: Quantize luma and chroma separately using K-means
  console.log('[Banding] Step 2: Quantizing with K-means...');
  const kChroma = Math.max(2, Math.floor(kLuma * kChromaRatio));
  console.log('[Banding] kLuma:', kLuma, 'kChroma:', kChroma);

  console.log('[Banding] Quantizing luma...');
  const quantizedY = quantize1D(ycbcr.y, kLuma);
  console.log('[Banding] Quantizing chroma...');
  const quantizedChroma = quantize2D(ycbcr.cb, ycbcr.cr, kChroma);
  console.log('[Banding] Quantization complete');
  
  // Step 3: Create detail preservation mask
  const gray = imageDataToGray(imageData);
  const gradient = sobelGradient(gray, width, height);
  const detailMask = createDetailMask(gradient, detailPercentile);
  const blurredMask = gaussianBlur(detailMask, width, height, maskBlurKernel, 1.0);
  
  // Step 4: Blend original and quantized based on detail mask
  let blendedY = blendChannels(quantizedY, ycbcr.y, blurredMask);
  let blendedCb = blendChannels(quantizedChroma.channel1, ycbcr.cb, blurredMask);
  let blendedCr = blendChannels(quantizedChroma.channel2, ycbcr.cr, blurredMask);
  
  // Step 5: Add dithering noise to non-detailed areas
  if (lumaDitherStrength > 0) {
    blendedY = addGaussianNoise(blendedY, lumaDitherStrength, blurredMask);
  }
  
  if (chromaDitherStrength > 0) {
    blendedCb = addGaussianNoise(blendedCb, chromaDitherStrength, blurredMask);
    blendedCr = addGaussianNoise(blendedCr, chromaDitherStrength, blurredMask);
  }
  
  // Step 6: Apply post-quantization blur to smooth bands
  if (postQuantBlurStrength > 0) {
    const smoothMask = invertMask(blurredMask);
    
    const blurredY = gaussianBlur(blendedY, width, height, 3, postQuantBlurStrength);
    const blurredCb = gaussianBlur(blendedCb, width, height, 3, postQuantBlurStrength);
    const blurredCr = gaussianBlur(blendedCr, width, height, 3, postQuantBlurStrength);
    
    blendedY = blendChannels(blendedY, blurredY, smoothMask);
    blendedCb = blendChannels(blendedCb, blurredCb, smoothMask);
    blendedCr = blendChannels(blendedCr, blurredCr, smoothMask);
  }
  
  // Step 7: Clamp values and convert back to RGB
  const finalYCbCr = {
    width,
    height,
    y: clampArray(blendedY, 0, 255),
    cb: clampArray(blendedCb, 0, 255),
    cr: clampArray(blendedCr, 0, 255)
  };
  
  return yCbCrToImageData(finalYCbCr);
};

/**
 * Create a paired image (banded | pristine) side-by-side
 * @param {ImageData} pristineImageData - Original pristine image
 * @param {ImageData} bandedImageData - Banded image
 * @returns {ImageData} Paired image (banded on left, pristine on right)
 */
const createPairedImage = (pristineImageData, bandedImageData) => {
  const { width, height } = pristineImageData;
  const pairedWidth = width * 2;
  
  const pairedImageData = new ImageData(pairedWidth, height);
  
  // Copy banded image to left half
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4;
      const dstIdx = (y * pairedWidth + x) * 4;
      
      pairedImageData.data[dstIdx] = bandedImageData.data[srcIdx];
      pairedImageData.data[dstIdx + 1] = bandedImageData.data[srcIdx + 1];
      pairedImageData.data[dstIdx + 2] = bandedImageData.data[srcIdx + 2];
      pairedImageData.data[dstIdx + 3] = bandedImageData.data[srcIdx + 3];
    }
  }
  
  // Copy pristine image to right half
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4;
      const dstIdx = (y * pairedWidth + (x + width)) * 4;
      
      pairedImageData.data[dstIdx] = pristineImageData.data[srcIdx];
      pairedImageData.data[dstIdx + 1] = pristineImageData.data[srcIdx + 1];
      pairedImageData.data[dstIdx + 2] = pristineImageData.data[srcIdx + 2];
      pairedImageData.data[dstIdx + 3] = pristineImageData.data[srcIdx + 3];
    }
  }
  
  return pairedImageData;
};

