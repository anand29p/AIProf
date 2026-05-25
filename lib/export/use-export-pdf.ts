'use client';

import { useState, useCallback } from 'react';
import { useStageStore } from '@/lib/store/stage';
import { toast } from 'sonner';
import { createLogger } from '@/lib/logger';

const log = createLogger('ExportPDF');

/**
 * Exports all slide-type scenes as a PDF.
 * Each slide is rendered via ThumbnailSlide into a hidden container,
 * captured with html2canvas, then assembled into a jsPDF document.
 */
export function useExportPDF() {
  const [exporting, setExporting] = useState(false);

  const exportPDF = useCallback(async () => {
    const { scenes, stage } = useStageStore.getState();
    const slideScenes = scenes.filter((s) => s.content?.type === 'slide');

    if (slideScenes.length === 0) {
      toast.error('No slides to export.');
      return;
    }

    setExporting(true);
    const toastId = toast.loading(`Exporting PDF (0 / ${slideScenes.length} slides)…`);

    try {
      // Dynamic imports — keep bundle lean
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ]);

      // A4 landscape in mm: 297 × 210
      const PDF_W = 297;
      const PDF_H = 210;
      const VIEWPORT = 1000;
      const RATIO = 0.5625; // 16:9

      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

      // Hidden render container
      const container = document.createElement('div');
      container.style.cssText = `
        position: fixed; top: -9999px; left: -9999px;
        width: ${VIEWPORT}px; height: ${VIEWPORT * RATIO}px;
        overflow: hidden; background: white;
      `;
      document.body.appendChild(container);

      for (let i = 0; i < slideScenes.length; i++) {
        const scene = slideScenes[i];
        const slide = (scene.content as { canvas: { elements: unknown[]; background?: unknown } }).canvas;

        // Render slide HTML into container using React
        const { createRoot } = await import('react-dom/client');
        const { createElement } = await import('react');
        const { ThumbnailSlide } = await import(
          '@/components/slide-renderer/components/ThumbnailSlide'
        );

        const slideData = {
          elements: slide.elements,
          background: slide.background,
          viewportSize: VIEWPORT,
          viewportRatio: RATIO,
        };

        await new Promise<void>((resolve) => {
          const root = createRoot(container);
          root.render(
            createElement(ThumbnailSlide, {
              slide: slideData as Parameters<typeof ThumbnailSlide>[0]['slide'],
              size: VIEWPORT,
              viewportSize: VIEWPORT,
              viewportRatio: RATIO,
            }),
          );
          // Give React time to paint
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });

        // Capture
        const canvas = await html2canvas(container, {
          scale: 1.5,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          width: VIEWPORT,
          height: VIEWPORT * RATIO,
          logging: false,
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.92);

        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, 0, PDF_W, PDF_H);

        toast.loading(`Exporting PDF (${i + 1} / ${slideScenes.length} slides)…`, { id: toastId });
      }

      document.body.removeChild(container);

      const filename = `${stage?.name ?? 'ai-prof-lesson'}.pdf`;
      pdf.save(filename);

      toast.success(`PDF exported: ${filename}`, { id: toastId });
    } catch (err) {
      log.error('PDF export failed:', err);
      toast.error('PDF export failed. Please try again.', { id: toastId });
    } finally {
      setExporting(false);
    }
  }, []);

  return { exporting, exportPDF };
}
