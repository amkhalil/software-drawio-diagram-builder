import { Router } from 'express';
import PptxGenJS from 'pptxgenjs';
import { Document, Packer, Paragraph, ImageRun } from 'docx';

export const exportRouter = Router();

// POST /api/export/pptx — body: { pngBase64, title, exhibitLabel }
exportRouter.post('/pptx', async (req, res) => {
  try {
    const { pngBase64, title, exhibitLabel } = req.body as {
      pngBase64: string; title: string; exhibitLabel?: string;
    };

    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE'; // 13.33" × 7.5"
    const slide = pptx.addSlide();

    // Title
    slide.addText(title ?? 'Architecture Diagram', {
      x: 0.3, y: 0.15, w: 12.5, h: 0.5,
      fontSize: 18, bold: true, color: '1B2B5A',
      fontFace: 'Calibri',
    });

    // Horizontal rule
    slide.addShape(pptx.ShapeType.line, {
      x: 0.3, y: 0.7, w: 12.5, h: 0, line: { color: '1B2B5A', width: 1.5 },
    });

    // Diagram image centred
    slide.addImage({
      data: `image/png;base64,${pngBase64}`,
      x: 0.5, y: 0.85, w: 12.3, h: 6.2, sizing: { type: 'contain', w: 12.3, h: 6.2 },
    });

    // Exhibit label bottom right
    if (exhibitLabel) {
      slide.addText(exhibitLabel, {
        x: 10, y: 7.1, w: 3, h: 0.3,
        fontSize: 9, color: '718096', align: 'right', fontFace: 'Courier New',
      });
    }

    const buffer = await pptx.write({ outputType: 'nodebuffer' }) as unknown as Buffer;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    res.setHeader('Content-Disposition', `attachment; filename="${(title ?? 'diagram').replace(/\s+/g, '-')}.pptx"`);
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/export/docx — body: { pngBase64, title }
exportRouter.post('/docx', async (req, res) => {
  try {
    const { pngBase64, title } = req.body as { pngBase64: string; title: string };
    const imgBuffer = Buffer.from(pngBase64, 'base64');

    const doc = new Document({
      sections: [{
        children: [
          new Paragraph({ text: title ?? 'Architecture Diagram', heading: 'Heading1' }),
          new Paragraph({
            children: [
              new ImageRun({ data: imgBuffer as Buffer, transformation: { width: 600, height: 380 }, type: 'png' }),
            ],
          }),
          new Paragraph({ text: '' }),
        ],
      }],
    });

    const buffer = await Packer.toBuffer(doc);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${(title ?? 'diagram').replace(/\s+/g, '-')}.docx"`);
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});
