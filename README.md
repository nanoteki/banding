# Image Banding Tool - Electron App

A desktop application for applying realistic banding effects to images, based on the Python reference implementation. Built with Electron and following functional programming principles.

## Features

- **Load Images**: Support for PNG, JPG, JPEG, GIF, and BMP formats
- **Real-time Preview**: Side-by-side comparison of original and banded images
- **Adjustable Parameters**: Fine-tune banding effects with intuitive sliders
  - Luma Clusters (k_luma): Controls luma quantization (4-48)
  - Chroma Ratio: Ratio of chroma to luma clusters (0.1-1.0)
  - Detail Percentile: Threshold for detail preservation (0-100)
  - Luma Dither Strength: Amount of noise for luma channel (0-5)
  - Chroma Dither Strength: Amount of noise for chroma channels (0-5)
  - Post-Quantization Blur: Blur strength after quantization (0-3)
- **Save Paired Images**: Export banded and pristine images side-by-side (banded | pristine)
- **Dark Theme UI**: Modern, easy-to-use interface

## Installation

1. Install dependencies:
```bash
npm install
```

This will install:
- **Electron**: Desktop app framework
- **ml-kmeans**: K-means clustering algorithm (from mljs ecosystem)

## Usage

### Running the Application

```bash
npm start
```

For development mode with DevTools:
```bash
npm run dev
```

### Using the App

1. **Load an Image**: Click "Load Image" button and select an image file
2. **Adjust Parameters**: Use the sliders to configure banding parameters
3. **Apply Banding**: Click "Apply Banding" to generate the banded preview
4. **Save Result**: Click "Save Paired Image" to export the paired image (banded | pristine)

### Parameter Guide

- **Lower k_luma values** (4-12) = More aggressive banding
- **Higher k_luma values** (20-48) = Subtle banding
- **Lower chroma ratio** (0.1-0.3) = More aggressive chroma banding
- **Higher detail percentile** (50-100) = Preserve more details
- **Dither strength** (1-3) = Add noise to reduce banding artifacts
- **Post-blur** (0.5-2) = Smooth band transitions

## Architecture

The application follows functional programming principles:

### File Structure

```
banding-electron/
├── src/
│   ├── main.js              # Electron main process
│   ├── preload.js           # Secure IPC bridge
│   ├── index.html           # UI layout
│   ├── styles.css           # Styling
│   ├── renderer.js          # UI logic and event handlers
│   ├── banding.js           # Main banding algorithm
│   └── utils/
│       ├── colorConversion.js  # RGB ↔ YCbCr conversion
│       ├── kmeans.js           # K-means clustering
│       └── imageProcessing.js  # Image processing utilities
├── python-reference/        # Original Python implementation
├── package.json
└── README.md
```

### Functional Programming Approach

- **Pure Functions**: All image processing functions are pure (no side effects)
- **Immutability**: Original data is never modified
- **Composition**: Complex operations built from simple, reusable functions
- **Separation of Concerns**: Clear separation between UI, business logic, and utilities

## Algorithm Overview

The banding algorithm follows these steps:

1. **Color Space Conversion**: Convert RGB to YCbCr (luma/chroma separation)
2. **Quantization**: Apply K-means clustering separately to luma and chroma channels
3. **Detail Preservation**: Create edge-detection mask to preserve fine details
4. **Blending**: Blend quantized and original images based on detail mask
5. **Dithering**: Add controlled noise to reduce visible banding
6. **Post-Processing**: Apply subtle blur to smooth band transitions
7. **Conversion**: Convert back to RGB color space

## Technical Details

### Libraries Used

- **ml-kmeans**: Industry-standard K-means clustering with k-means++ initialization (from mljs ecosystem)
- **Custom implementations**:
  - Gaussian Blur: Separable convolution for efficient blurring
  - Edge Detection: Sobel operator for gradient calculation
  - Color Conversion: Standard RGB ↔ YCbCr transformation matrices

## Development

The codebase is structured to be:
- **Modular**: Each utility has a single responsibility
- **Testable**: Pure functions are easy to test
- **Maintainable**: Clear naming and functional composition
- **Extensible**: Easy to add new image processing operations

## License

MIT

