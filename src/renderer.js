// Main renderer script - UI logic and event handlers

// State management using functional approach
const createAppState = () => ({
  originalImageData: null,
  bandedImageData: null,
  parameters: {
    kLuma: 16,
    kChromaRatio: 0.5,
    detailPercentile: 35,
    lumaDitherStrength: 1.5,
    chromaDitherStrength: 0.8,
    postQuantBlurStrength: 0.5
  },
  // Directory mode state
  directoryMode: false,
  imageFiles: [],
  currentImageIndex: 0
});

let appState = createAppState();

// DOM elements
const elements = {
  loadImageBtn: document.getElementById('loadImageBtn'),
  loadDirectoryBtn: document.getElementById('loadDirectoryBtn'),
  reviewToolBtn: document.getElementById('reviewToolBtn'),
  applyBtn: document.getElementById('applyBtn'),
  saveBtn: document.getElementById('saveBtn'),
  resetBtn: document.getElementById('resetBtn'),
  originalCanvas: document.getElementById('originalCanvas'),
  bandedCanvas: document.getElementById('bandedCanvas'),
  originalPlaceholder: document.getElementById('originalPlaceholder'),
  bandedPlaceholder: document.getElementById('bandedPlaceholder'),
  statusMessage: document.getElementById('statusMessage'),
  processingIndicator: document.getElementById('processingIndicator'),
  // Navigation elements
  imageNavigation: document.getElementById('imageNavigation'),
  imageCounter: document.getElementById('imageCounter'),
  currentImageName: document.getElementById('currentImageName'),
  imageSlider: document.getElementById('imageSlider'),
  prevImageBtn: document.getElementById('prevImageBtn'),
  nextImageBtn: document.getElementById('nextImageBtn'),
  sliders: {
    kLuma: document.getElementById('kLumaSlider'),
    kChromaRatio: document.getElementById('kChromaRatioSlider'),
    detailPercentile: document.getElementById('detailPercentileSlider'),
    lumaDither: document.getElementById('lumaDitherSlider'),
    chromaDither: document.getElementById('chromaDitherSlider'),
    postBlur: document.getElementById('postBlurSlider')
  },
  values: {
    kLuma: document.getElementById('kLumaValue'),
    kChromaRatio: document.getElementById('kChromaRatioValue'),
    detailPercentile: document.getElementById('detailPercentileValue'),
    lumaDither: document.getElementById('lumaDitherValue'),
    chromaDither: document.getElementById('chromaDitherValue'),
    postBlur: document.getElementById('postBlurValue')
  }
};

// Debounce utility
let debounceTimer = null;
const debounce = (func, delay) => {
  return (...args) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => func(...args), delay);
  };
};

// Show/hide processing indicator
const showProcessing = () => {
  elements.processingIndicator.classList.add('active');
};

const hideProcessing = () => {
  elements.processingIndicator.classList.remove('active');
};

// Utility functions
const showStatus = (message, type = 'info') => {
  elements.statusMessage.textContent = message;
  elements.statusMessage.className = `status-message visible ${type}`;
  setTimeout(() => {
    elements.statusMessage.classList.remove('visible');
  }, 3000);
};

const updateButtonStates = () => {
  const hasImage = appState.originalImageData !== null;
  const hasBanded = appState.bandedImageData !== null;
  
  elements.applyBtn.disabled = !hasImage;
  elements.saveBtn.disabled = !hasBanded;
  elements.resetBtn.disabled = !hasImage;
};

const displayImage = (canvas, imageData, placeholder) => {
  if (!imageData) return;
  
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  
  const ctx = canvas.getContext('2d');
  ctx.putImageData(imageData, 0, 0);
  
  canvas.classList.add('visible');
  placeholder.classList.add('hidden');
};

const clearCanvas = (canvas, placeholder) => {
  canvas.classList.remove('visible');
  placeholder.classList.remove('hidden');
};

// Load image from base64 data
const loadImageFromData = (base64Data, filePath = null) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Create canvas to extract ImageData
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = img.width;
      tempCanvas.height = img.height;

      const ctx = tempCanvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      appState.originalImageData = ctx.getImageData(0, 0, img.width, img.height);
      appState.bandedImageData = null;

      displayImage(elements.originalCanvas, appState.originalImageData, elements.originalPlaceholder);
      clearCanvas(elements.bandedCanvas, elements.bandedPlaceholder);

      updateButtonStates();

      // Update navigation display if in directory mode
      if (appState.directoryMode && filePath) {
        const fileName = filePath.split(/[\\/]/).pop();
        elements.currentImageName.textContent = fileName;
        elements.imageCounter.textContent = `Image ${appState.currentImageIndex + 1} of ${appState.imageFiles.length}`;
      }

      showStatus('Image loaded successfully', 'success');

      // Auto-apply banding with default parameters
      debouncedApplyBanding();
      resolve();
    };

    img.onerror = () => {
      showStatus('Failed to load image', 'error');
      reject(new Error('Failed to load image'));
    };

    img.src = `data:image/png;base64,${base64Data}`;
  });
};

// Single image loading
const loadImage = async () => {
  try {
    const result = await window.electronAPI.openFile();

    if (result.canceled) {
      return;
    }

    // Exit directory mode
    appState.directoryMode = false;
    appState.imageFiles = [];
    appState.currentImageIndex = 0;
    elements.imageNavigation.style.display = 'none';

    await loadImageFromData(result.data, result.filePath);
  } catch (error) {
    console.error('Error loading image:', error);
    showStatus('Error loading image', 'error');
  }
};

// Directory loading
const loadDirectory = async () => {
  try {
    const result = await window.electronAPI.openDirectory();

    if (result.canceled || !result.imageFiles || result.imageFiles.length === 0) {
      if (!result.canceled) {
        showStatus('No images found in directory', 'error');
      }
      return;
    }

    // Enter directory mode
    appState.directoryMode = true;
    appState.imageFiles = result.imageFiles;
    appState.currentImageIndex = 0;

    // Show navigation controls
    elements.imageNavigation.style.display = 'block';
    elements.imageSlider.max = appState.imageFiles.length - 1;
    elements.imageSlider.value = 0;

    // Load first image
    await loadImageAtIndex(0);

    showStatus(`Loaded directory with ${appState.imageFiles.length} images`, 'success');
  } catch (error) {
    console.error('Error loading directory:', error);
    showStatus('Error loading directory', 'error');
  }
};

// Load image at specific index
const loadImageAtIndex = async (index) => {
  if (index < 0 || index >= appState.imageFiles.length) {
    return;
  }

  try {
    appState.currentImageIndex = index;
    elements.imageSlider.value = index;

    const filePath = appState.imageFiles[index];
    const result = await window.electronAPI.loadImage(filePath);

    if (!result.success) {
      showStatus(`Error loading image: ${result.error}`, 'error');
      return;
    }

    await loadImageFromData(result.data, filePath);

    // Update navigation buttons
    elements.prevImageBtn.disabled = index === 0;
    elements.nextImageBtn.disabled = index === appState.imageFiles.length - 1;
  } catch (error) {
    console.error('Error loading image at index:', error);
    showStatus('Error loading image', 'error');
  }
};

// Navigation functions
const goToPreviousImage = () => {
  if (appState.currentImageIndex > 0) {
    loadImageAtIndex(appState.currentImageIndex - 1);
  }
};

const goToNextImage = () => {
  if (appState.currentImageIndex < appState.imageFiles.length - 1) {
    loadImageAtIndex(appState.currentImageIndex + 1);
  }
};

const onImageSliderChange = () => {
  const index = parseInt(elements.imageSlider.value);
  loadImageAtIndex(index);
};

// Apply banding
const applyBanding = () => {
  if (!appState.originalImageData) {
    showStatus('Please load an image first', 'error');
    return;
  }

  try {
    showProcessing();
    showStatus('Applying banding...', 'info');
    elements.applyBtn.disabled = true;

    // Use setTimeout to allow UI to update
    setTimeout(() => {
      try {
        console.log('Starting banding with parameters:', appState.parameters);
        console.log('Image size:', appState.originalImageData.width, 'x', appState.originalImageData.height);

        appState.bandedImageData = addBandingArtifact(
          appState.originalImageData,
          appState.parameters
        );

        console.log('Banding complete');
        displayImage(elements.bandedCanvas, appState.bandedImageData, elements.bandedPlaceholder);
        updateButtonStates();
        showStatus('Banding applied successfully', 'success');
        hideProcessing();
      } catch (error) {
        console.error('Error applying banding:', error);
        console.error('Error stack:', error.stack);
        showStatus('Error applying banding: ' + error.message, 'error');
        elements.applyBtn.disabled = false;
        hideProcessing();
      }
    }, 100);
  } catch (error) {
    console.error('Error applying banding:', error);
    showStatus('Error applying banding', 'error');
    elements.applyBtn.disabled = false;
  }
};

// Save paired image
const savePairedImage = async () => {
  if (!appState.originalImageData || !appState.bandedImageData) {
    showStatus('Please apply banding first', 'error');
    return;
  }
  
  try {
    // Create paired image
    const pairedImageData = createPairedImage(
      appState.originalImageData,
      appState.bandedImageData
    );
    
    // Convert to canvas and then to base64
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = pairedImageData.width;
    tempCanvas.height = pairedImageData.height;
    
    const ctx = tempCanvas.getContext('2d');
    ctx.putImageData(pairedImageData, 0, 0);
    
    const base64Data = tempCanvas.toDataURL('image/png');
    
    const result = await window.electronAPI.saveFile(base64Data);
    
    if (result.success) {
      showStatus('Paired image saved successfully', 'success');
    } else {
      showStatus('Save cancelled', 'info');
    }
  } catch (error) {
    console.error('Error saving image:', error);
    showStatus('Error saving image', 'error');
  }
};

// Reset parameters
const resetParameters = () => {
  const defaults = createAppState().parameters;

  elements.sliders.kLuma.value = defaults.kLuma;
  elements.sliders.kChromaRatio.value = defaults.kChromaRatio;
  elements.sliders.detailPercentile.value = defaults.detailPercentile;
  elements.sliders.lumaDither.value = defaults.lumaDitherStrength;
  elements.sliders.chromaDither.value = defaults.chromaDitherStrength;
  elements.sliders.postBlur.value = defaults.postQuantBlurStrength;

  updateSliderValues();
  showStatus('Parameters reset to defaults', 'info');

  // Auto-apply with reset values
  if (appState.originalImageData) {
    debouncedApplyBanding();
  }
};

// Auto-apply banding with debounce (waits 3 seconds after user stops adjusting)
const debouncedApplyBanding = debounce(() => {
  if (appState.originalImageData) {
    applyBanding();
  }
}, 3000);

// Update slider values
const updateSliderValues = () => {
  appState.parameters.kLuma = parseInt(elements.sliders.kLuma.value);
  appState.parameters.kChromaRatio = parseFloat(elements.sliders.kChromaRatio.value);
  appState.parameters.detailPercentile = parseInt(elements.sliders.detailPercentile.value);
  appState.parameters.lumaDitherStrength = parseFloat(elements.sliders.lumaDither.value);
  appState.parameters.chromaDitherStrength = parseFloat(elements.sliders.chromaDither.value);
  appState.parameters.postQuantBlurStrength = parseFloat(elements.sliders.postBlur.value);

  elements.values.kLuma.textContent = appState.parameters.kLuma;
  elements.values.kChromaRatio.textContent = appState.parameters.kChromaRatio.toFixed(2);
  elements.values.detailPercentile.textContent = appState.parameters.detailPercentile;
  elements.values.lumaDither.textContent = appState.parameters.lumaDitherStrength.toFixed(1);
  elements.values.chromaDither.textContent = appState.parameters.chromaDitherStrength.toFixed(1);
  elements.values.postBlur.textContent = appState.parameters.postQuantBlurStrength.toFixed(1);

  // Auto-apply banding after user stops adjusting sliders
  debouncedApplyBanding();
};

// Navigate to review tool
const openReviewTool = () => {
  window.location.href = 'review.html';
};

// Event listeners
elements.loadImageBtn.addEventListener('click', loadImage);
elements.loadDirectoryBtn.addEventListener('click', loadDirectory);
elements.reviewToolBtn.addEventListener('click', openReviewTool);
elements.applyBtn.addEventListener('click', applyBanding);
elements.saveBtn.addEventListener('click', savePairedImage);
elements.resetBtn.addEventListener('click', resetParameters);

// Navigation event listeners
elements.prevImageBtn.addEventListener('click', goToPreviousImage);
elements.nextImageBtn.addEventListener('click', goToNextImage);
elements.imageSlider.addEventListener('input', onImageSliderChange);

// Slider event listeners
Object.values(elements.sliders).forEach(slider => {
  slider.addEventListener('input', updateSliderValues);
});

// Initialize
updateButtonStates();
updateSliderValues();

