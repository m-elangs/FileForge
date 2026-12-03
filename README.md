# FileForge — All-in-One Browser File & PDF Toolkit

FileForge is a production-ready, 100% client-side file and PDF utility platform built with React, TypeScript, Vite, Tailwind CSS, and shadcn/ui. All processing runs locally in the user's browser with zero backend servers, cloud storage, or external APIs.

## Features & Routes

- **`/` — Homepage**: Productivity-focused overview with quick navigation to all tools, workflow breakdown, and local-only privacy architecture.
- **`/compress` — Compress Files**: Batch compress `JPG`, `JPEG`, `PNG`, `WebP`, and `PDF` files.
  - Images: Low/Medium/High presets, custom quality slider (`30–100%`), width/height resizing, format conversion, and side-by-side before/after visual comparison.
  - PDFs: Low/Recommended/High presets, non-raster structural & embedded JPEG stream optimization (preserving selectable text, links, and vectors), optional page rasterization with clear trade-off warnings, and honest size reporting.
  - Export individual files or bundle all outputs as a `.zip` archive.
- **`/merge-pdf` — Merge PDF**: Upload multiple PDFs, inspect page counts and cover thumbnails, drag-and-drop to reorder documents, and export as `fileforge_merged_document.pdf`.
- **`/organize-pdf` — Organize PDF Pages**: Render interactive thumbnails for every page, drag-and-drop reorder, multi-select (`Click` / `Shift+Click` / Select All), rotate left/right, duplicate, delete, extract selected pages, reset changes, and download the modified PDF.
- **`/split-pdf` — Split PDF**: Split by custom page ranges (`1-3, 4-6`), fixed page intervals, visual thumbnail selection, or extract every single page, with individual PDF or `.zip` archive downloads.
- **`/privacy` — Privacy Policy**: Transparent explanation of in-memory browser processing and how to verify zero network activity.
- **`/about` — About Us**: Architectural principles and open-source client-side stack.

## Getting Started

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
