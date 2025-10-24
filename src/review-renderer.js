// Image Review Tool - Renderer Script

// State management
const createReviewState = () => ({
  imageFiles: [],
  currentImageIndex: 0,
  deletedFiles: new Set(),
  reviewedIndices: new Set(),
  directoryPath: null
});

let reviewState = createReviewState();

// DOM elements
const elements = {
  loadDirectoryBtn: document.getElementById('loadDirectoryBtn'),
  backToMainBtn: document.getElementById('backToMainBtn'),
  deleteBtn: document.getElementById('deleteBtn'),
  keepBtn: document.getElementById('keepBtn'),
  imageCanvas: document.getElementById('imageCanvas'),
  imagePlaceholder: document.getElementById('imagePlaceholder'),
  imageNavigation: document.getElementById('imageNavigation'),
  imageCounter: document.getElementById('imageCounter'),
  currentImageName: document.getElementById('currentImageName'),
  imageSlider: document.getElementById('imageSlider'),
  prevImageBtn: document.getElementById('prevImageBtn'),
  nextImageBtn: document.getElementById('nextImageBtn'),
  statusMessage: document.getElementById('statusMessage'),
  // Stats
  totalImages: document.getElementById('totalImages'),
  reviewedCount: document.getElementById('reviewedCount'),
  deletedCount: document.getElementById('deletedCount'),
  remainingCount: document.getElementById('remainingCount')
};

// Utility functions
const showStatus = (message, type = 'info') => {
  elements.statusMessage.textContent = message;
  elements.statusMessage.className = `status-message visible ${type}`;
  setTimeout(() => {
    elements.statusMessage.classList.remove('visible');
  }, 3000);
};

const updateStats = () => {
  const total = reviewState.imageFiles.length;
  const deleted = reviewState.deletedFiles.size;
  const reviewed = reviewState.reviewedIndices.size;
  const remaining = total - deleted;

  elements.totalImages.textContent = total;
  elements.deletedCount.textContent = deleted;
  elements.reviewedCount.textContent = reviewed;
  elements.remainingCount.textContent = remaining;
};

const updateButtonStates = () => {
  const hasImages = reviewState.imageFiles.length > 0;
  const currentIndex = reviewState.currentImageIndex;
  const totalImages = reviewState.imageFiles.length;

  elements.deleteBtn.disabled = !hasImages;
  elements.keepBtn.disabled = !hasImages;
  elements.prevImageBtn.disabled = currentIndex === 0;
  elements.nextImageBtn.disabled = currentIndex >= totalImages - 1;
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
const loadImageFromData = (base64Data, filePath) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Create canvas to extract ImageData
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = img.width;
      tempCanvas.height = img.height;

      const ctx = tempCanvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, img.width, img.height);
      displayImage(elements.imageCanvas, imageData, elements.imagePlaceholder);

      // Update navigation display
      const fileName = filePath.split(/[\\/]/).pop();
      elements.currentImageName.textContent = fileName;
      elements.imageCounter.textContent = `Image ${reviewState.currentImageIndex + 1} of ${reviewState.imageFiles.length}`;

      resolve();
    };

    img.onerror = () => {
      showStatus('Failed to load image', 'error');
      reject(new Error('Failed to load image'));
    };

    img.src = `data:image/png;base64,${base64Data}`;
  });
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

    // Reset state
    reviewState = createReviewState();
    reviewState.imageFiles = result.imageFiles;
    reviewState.directoryPath = result.dirPath;
    reviewState.currentImageIndex = 0;

    // Show navigation controls
    elements.imageNavigation.style.display = 'block';
    elements.imageSlider.max = reviewState.imageFiles.length - 1;
    elements.imageSlider.value = 0;

    // Load first image
    await loadImageAtIndex(0);

    updateStats();
    showStatus(`Loaded directory with ${reviewState.imageFiles.length} images`, 'success');
  } catch (error) {
    console.error('Error loading directory:', error);
    showStatus('Error loading directory', 'error');
  }
};

// Load image at specific index
const loadImageAtIndex = async (index) => {
  if (index < 0 || index >= reviewState.imageFiles.length) {
    return;
  }

  try {
    reviewState.currentImageIndex = index;
    elements.imageSlider.value = index;

    const filePath = reviewState.imageFiles[index];
    
    // Check if file was deleted
    if (reviewState.deletedFiles.has(filePath)) {
      showStatus('This image has been deleted', 'warning');
      clearCanvas(elements.imageCanvas, elements.imagePlaceholder);
      updateButtonStates();
      return;
    }

    const result = await window.electronAPI.loadImage(filePath);

    if (!result.success) {
      showStatus(`Error loading image: ${result.error}`, 'error');
      return;
    }

    await loadImageFromData(result.data, filePath);
    updateButtonStates();
  } catch (error) {
    console.error('Error loading image at index:', error);
    showStatus('Error loading image', 'error');
  }
};

// Navigation functions
const goToPreviousImage = () => {
  if (reviewState.currentImageIndex > 0) {
    loadImageAtIndex(reviewState.currentImageIndex - 1);
  }
};

const goToNextImage = () => {
  if (reviewState.currentImageIndex < reviewState.imageFiles.length - 1) {
    loadImageAtIndex(reviewState.currentImageIndex + 1);
  }
};

const onImageSliderChange = () => {
  const index = parseInt(elements.imageSlider.value);
  loadImageAtIndex(index);
};

// Delete current image
const deleteCurrentImage = async () => {
  if (reviewState.imageFiles.length === 0) {
    return;
  }

  const currentFilePath = reviewState.imageFiles[reviewState.currentImageIndex];
  
  if (reviewState.deletedFiles.has(currentFilePath)) {
    showStatus('Image already deleted', 'warning');
    return;
  }

  try {
    const result = await window.electronAPI.deleteImage(currentFilePath);

    if (result.success) {
      reviewState.deletedFiles.add(currentFilePath);
      reviewState.reviewedIndices.add(reviewState.currentImageIndex);
      updateStats();
      
      const fileName = currentFilePath.split(/[\\/]/).pop();
      showStatus(`Deleted: ${fileName}`, 'success');

      // Move to next image if available
      if (reviewState.currentImageIndex < reviewState.imageFiles.length - 1) {
        await goToNextImage();
      } else if (reviewState.currentImageIndex > 0) {
        await goToPreviousImage();
      } else {
        // No more images
        clearCanvas(elements.imageCanvas, elements.imagePlaceholder);
        updateButtonStates();
      }
    } else {
      showStatus(`Failed to delete image: ${result.error}`, 'error');
    }
  } catch (error) {
    console.error('Error deleting image:', error);
    showStatus('Error deleting image', 'error');
  }
};

// Keep current image and move to next
const keepAndNext = () => {
  if (reviewState.imageFiles.length === 0) {
    return;
  }

  reviewState.reviewedIndices.add(reviewState.currentImageIndex);
  updateStats();

  if (reviewState.currentImageIndex < reviewState.imageFiles.length - 1) {
    goToNextImage();
  } else {
    showStatus('All images reviewed!', 'success');
  }
};

// Back to main page
const backToMain = () => {
  window.location.href = 'index.html';
};

// Keyboard shortcuts
const handleKeyPress = (event) => {
  // Prevent default for arrow keys and delete
  if (['ArrowLeft', 'ArrowRight', 'Delete'].includes(event.key)) {
    event.preventDefault();
  }

  switch (event.key) {
    case 'ArrowLeft':
      goToPreviousImage();
      break;
    case 'ArrowRight':
      keepAndNext();
      break;
    case 'Delete':
      deleteCurrentImage();
      break;
  }
};

// Event listeners
elements.loadDirectoryBtn.addEventListener('click', loadDirectory);
elements.backToMainBtn.addEventListener('click', backToMain);
elements.deleteBtn.addEventListener('click', deleteCurrentImage);
elements.keepBtn.addEventListener('click', keepAndNext);
elements.prevImageBtn.addEventListener('click', goToPreviousImage);
elements.nextImageBtn.addEventListener('click', goToNextImage);
elements.imageSlider.addEventListener('input', onImageSliderChange);

// Keyboard event listener
document.addEventListener('keydown', handleKeyPress);

// Initialize
updateButtonStates();
updateStats();

