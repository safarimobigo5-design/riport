import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

export async function exportElementToPdf(element: HTMLElement, filename: string): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#FFFFFF',
    windowWidth: 900,
    onclone: (clonedDoc) => {
      const target = clonedDoc.querySelector('[data-pdf-root="true"]') as HTMLElement | null;
      if (target) {
        target.style.width = '794px';
        target.style.maxWidth = '794px';
        target.style.margin = '0';
        target.style.backgroundColor = '#FFFFFF';
        const article = target.querySelector('article');
        if (article) {
          article.style.border = 'none';
          article.style.borderRadius = '0';
          article.style.padding = '24px 28px';
        }
      }
    },
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();
  const marginMm = 10;
  const contentWidthMm = pageWidthMm - marginMm * 2;
  const contentHeightMm = pageHeightMm - marginMm * 2;

  const pxPerMm = canvas.width / contentWidthMm;
  const pageHeightPx = Math.floor(contentHeightMm * pxPerMm);

  let offsetY = 0;
  let pageIndex = 0;

  while (offsetY < canvas.height) {
    const sliceHeightPx = Math.min(pageHeightPx, canvas.height - offsetY);
    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = canvas.width;
    pageCanvas.height = sliceHeightPx;

    const ctx = pageCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
      ctx.drawImage(
        canvas,
        0,
        offsetY,
        canvas.width,
        sliceHeightPx,
        0,
        0,
        canvas.width,
        sliceHeightPx,
      );
    }

    const imgData = pageCanvas.toDataURL('image/png');
    const sliceHeightMm = sliceHeightPx / pxPerMm;

    if (pageIndex > 0) {
      pdf.addPage();
    }
    pdf.addImage(imgData, 'PNG', marginMm, marginMm, contentWidthMm, sliceHeightMm);

    offsetY += sliceHeightPx;
    pageIndex += 1;
  }

  const safeName = filename.replace(/[/\\?%*:|"<>]/g, '-').trim() || 'monthly-report.pdf';
  pdf.save(safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);
}
