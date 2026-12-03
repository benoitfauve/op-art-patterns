const preview = document.querySelector("#preview");
const previewContext = preview.getContext("2d", { willReadFrequently: true });
const uploadInput = document.querySelector("#image-upload");
const lineCountInput = document.querySelector("#line-count");
const smoothingInput = document.querySelector("#smoothing");
const lineCountValue = document.querySelector("#line-count-value");
const smoothingValue = document.querySelector("#smoothing-value");
const imageName = document.querySelector("#image-name");
const dimensions = document.querySelector("#dimensions");
const emptyState = document.querySelector("#empty-state");
const exportButton = document.querySelector("#export-button");
const exportStatus = document.querySelector("#export-status");
const viewToggle = document.querySelector("#view-toggle");
const aboutDialog = document.querySelector("#about-dialog");

let sourceImage = new Image();
let sourceName = "Alan Turing";
let showOriginal = false;
let renderQueued = false;
let activeObjectUrl = null;

function gaussianKernel(radius) {
  if (radius <= 1) return [1];
  const sigma = 0.3 * ((radius - 1) * 0.5 - 1) + 0.8;
  const half = Math.floor(radius / 2);
  const kernel = [];
  let total = 0;
  for (let offset = -half; offset <= half; offset++) {
    const weight = Math.exp(-(offset * offset) / (2 * sigma * sigma));
    kernel.push(weight);
    total += weight;
  }
  return kernel.map((weight) => weight / total);
}

function softenPixels(pixels, width, height, radius) {
  const kernel = gaussianKernel(radius);
  if (kernel.length === 1) return pixels;

  const half = Math.floor(kernel.length / 2);
  const intermediate = new Float32Array(pixels.length);
  const softened = new Float32Array(pixels.length);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let value = 0;
      for (let k = -half; k <= half; k++) {
        const sampleX = Math.max(0, Math.min(width - 1, x + k));
        value += pixels[y * width + sampleX] * kernel[k + half];
      }
      intermediate[y * width + x] = value;
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let value = 0;
      for (let k = -half; k <= half; k++) {
        const sampleY = Math.max(0, Math.min(height - 1, y + k));
        value += intermediate[sampleY * width + x] * kernel[k + half];
      }
      softened[y * width + x] = value;
    }
  }
  return softened;
}

function renderImage(targetCanvas, maxDimension = Infinity) {
  if (!sourceImage.complete || !sourceImage.naturalWidth) return;

  const scale = Math.min(1, maxDimension / Math.max(sourceImage.naturalWidth, sourceImage.naturalHeight));
  const width = Math.max(1, Math.round(sourceImage.naturalWidth * scale));
  const height = Math.max(1, Math.round(sourceImage.naturalHeight * scale));
  const lineCount = Math.min(Number(lineCountInput.value), width);
  const radius = Number(smoothingInput.value);
  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = lineCount;
  sampleCanvas.height = height;
  const sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
  sampleContext.imageSmoothingEnabled = true;
  sampleContext.imageSmoothingQuality = "high";
  sampleContext.drawImage(sourceImage, 0, 0, lineCount, height);

  const sampleData = sampleContext.getImageData(0, 0, lineCount, height).data;
  const gray = new Float32Array(lineCount * height);
  for (let pixel = 0; pixel < gray.length; pixel++) {
    const offset = pixel * 4;
    gray[pixel] = 0.299 * sampleData[offset] + 0.587 * sampleData[offset + 1] + 0.114 * sampleData[offset + 2];
  }
  const smoothed = softenPixels(gray, lineCount, height, radius);
  const output = targetCanvas.getContext("2d");
  targetCanvas.width = width;
  targetCanvas.height = height;
  const image = output.createImageData(width, height);
  for (let alpha = 3; alpha < image.data.length; alpha += 4) image.data[alpha] = 255;

  for (let y = 0; y < height; y++) {
    for (let line = 0; line < lineCount; line++) {
      const start = Math.round((line * width) / lineCount);
      const end = Math.round(((line + 1) * width) / lineCount);
      const lineWidth = end - start;
      const thickness = Math.max(1, Math.round(1 + (smoothed[y * lineCount + line] / 255) * (lineWidth - 1)));
      const center = (start + end) / 2;
      const x1 = Math.max(0, Math.floor(center - thickness / 2));
      const x2 = Math.min(width, Math.ceil(center + thickness / 2));

      for (let x = x1; x < x2; x++) {
        const offset = (y * width + x) * 4;
        image.data[offset] = 255;
        image.data[offset + 1] = 255;
        image.data[offset + 2] = 255;
        image.data[offset + 3] = 255;
      }
    }
  }
  output.putImageData(image, 0, 0);
}

function updatePreview() {
  renderQueued = false;
  if (!sourceImage.complete || !sourceImage.naturalWidth) return;
  if (showOriginal) {
    const frame = document.querySelector("#canvas-frame");
    const width = Math.min(1000, sourceImage.naturalWidth);
    const scale = width / sourceImage.naturalWidth;
    preview.width = width;
    preview.height = Math.round(sourceImage.naturalHeight * scale);
    previewContext.clearRect(0, 0, preview.width, preview.height);
    previewContext.drawImage(sourceImage, 0, 0, preview.width, preview.height);
    frame.style.aspectRatio = `${sourceImage.naturalWidth} / ${sourceImage.naturalHeight}`;
    return;
  }
  renderImage(preview, 1000);
  document.querySelector("#canvas-frame").style.aspectRatio = `${preview.width} / ${preview.height}`;
}

function queuePreview() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(updatePreview);
}

function setSource(image, name) {
  sourceImage = image;
  sourceName = name;
  showOriginal = false;
  imageName.textContent = name.toUpperCase();
  dimensions.textContent = `${image.naturalWidth} × ${image.naturalHeight} PX`;
  emptyState.hidden = true;
  viewToggle.setAttribute("aria-label", "View original");
  viewToggle.title = "View original";
  queuePreview();
}

sourceImage.onload = () => setSource(sourceImage, sourceName);
sourceImage.onerror = () => {
  exportStatus.textContent = "Could not load the sample image.";
  emptyState.hidden = false;
};
sourceImage.src = "examples/alan-turing.jpg";

document.querySelector("#upload-trigger").addEventListener("click", () => uploadInput.click());
function loadExample(path, name) {
  const image = new Image();
  image.onload = () => setSource(image, name);
  image.onerror = () => {
    exportStatus.textContent = `Could not load ${name}.`;
  };
  image.src = path;
}

document.querySelector("#example1").addEventListener("click", () => {
  loadExample("examples/alan-turing.jpg", "Alan Turing");
});
document.querySelector("#example2").addEventListener("click", () => {
  loadExample("examples/gradient-form.svg", "Gradient form");
});

uploadInput.addEventListener("change", () => {
  const file = uploadInput.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    exportStatus.textContent = "Please choose an image file.";
    uploadInput.value = "";
    return;
  }
  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = URL.createObjectURL(file);
  const nextImage = new Image();
  nextImage.onload = () => setSource(nextImage, file.name);
  nextImage.onerror = () => {
    exportStatus.textContent = "This image could not be opened.";
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  };
  nextImage.src = activeObjectUrl;
  exportStatus.textContent = "";
});

lineCountInput.addEventListener("input", () => {
  lineCountValue.value = lineCountInput.value;
  queuePreview();
});
smoothingInput.addEventListener("input", () => {
  smoothingValue.value = smoothingInput.value;
  queuePreview();
});

function setOriginalPreview(isVisible) {
  if (showOriginal === isVisible) return;
  showOriginal = isVisible;
  queuePreview();
}

viewToggle.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  viewToggle.setPointerCapture(event.pointerId);
  setOriginalPreview(true);
});
viewToggle.addEventListener("pointerup", () => setOriginalPreview(false));
viewToggle.addEventListener("pointercancel", () => setOriginalPreview(false));
viewToggle.addEventListener("blur", () => setOriginalPreview(false));
viewToggle.addEventListener("keydown", (event) => {
  if (event.key !== " " && event.key !== "Enter") return;
  event.preventDefault();
  setOriginalPreview(true);
});
viewToggle.addEventListener("keyup", (event) => {
  if (event.key === " " || event.key === "Enter") setOriginalPreview(false);
});

exportButton.addEventListener("click", () => {
  if (!sourceImage.complete || !sourceImage.naturalWidth) {
    exportStatus.textContent = "Choose an image before exporting.";
    return;
  }

  exportButton.disabled = true;
  exportStatus.textContent = "Rendering…";
  setTimeout(() => {
    const restoreButton = () => {
      exportButton.disabled = false;
    };

    try {
      const exportCanvas = document.createElement("canvas");
      renderImage(exportCanvas);
      exportCanvas.toBlob((blob) => {
        if (!blob) {
          exportStatus.textContent = "The PNG could not be created. Try a smaller image.";
          restoreButton();
          return;
        }
        try {
          const downloadUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = downloadUrl;
          link.download = `${sourceName.replace(/\.[^.]+$/, "")}-opart.png`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
          exportStatus.textContent = `PNG exported · ${exportCanvas.width} × ${exportCanvas.height}`;
        } catch (error) {
          exportStatus.textContent = error instanceof Error ? `Export failed: ${error.message}` : "Export failed.";
        } finally {
          restoreButton();
        }
      }, "image/png");
    } catch (error) {
      exportStatus.textContent = error instanceof Error ? `Render failed: ${error.message}` : "Render failed.";
      restoreButton();
    }
  }, 20);
});

document.querySelector("#about-open").addEventListener("click", () => aboutDialog.showModal());
