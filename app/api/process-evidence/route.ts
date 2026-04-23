import { NextResponse } from 'next/server';
import { PDFDocument } from 'pdf-lib';
import { GoogleGenAI } from '@google/genai';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { files, userApiKey, evidenceItems } = body; // Array of { base64: string, type: string, name: string }

    const apiKey = userApiKey || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("API Key không hợp lệ. Vui lòng vào Cài đặt (Settings) để cấu hình lại Gemini API Key của bạn.");
    }
    const ai = new GoogleGenAI({ apiKey });

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 });
    }

    const categoryDescriptions = (evidenceItems && Array.isArray(evidenceItems))
      ? evidenceItems.map((item: any) => `- '${item.id}': ${item.label}`).join('\n      ')
      : `- 'f1': Joint bank account statements
      - 'f2': Shared bills (electricity, water, internet)
      - 'f3': Joint assets (car, property)
      - 'h1': Joint lease agreement or property deed
      - 'h2': Correspondence to same address
      - 'h3': Statement on shared housework
      - 's1': Photos with family and friends
      - 's2': Joint travel evidence (flight tickets, hotels)
      - 's3': Joint invitations to events
      - 'c1': Relationship statements (Applicant & Sponsor)
      - 'c2': Superannuation beneficiary naming
      - 'c3': Wills naming each other`;

    // Step 1: Document Analysis & Information Extraction
    // We analyze ALL files to determine the category and the FULL date range.
    
    const prompt = `
      You are an expert Australian Immigration Assistant.
      Analyze ALL the provided documents (which are part of a Partner Visa 820/801 application).
      Assume all documents in this batch belong to the SAME evidence category.
      
      Task A - Classification: Identify the exact type of evidence based on the DHA 4 pillars.
      Match it to ONE of the following category IDs:
      ${categoryDescriptions}
      
      Task B - Date Extraction: Look at ALL the provided documents. Extract the EARLIEST start date and the LATEST end date across the entire batch.
      For example, if one bill is Jan-Feb and another is Mar-Apr, the range should be Jan to Apr.
      
      Return a JSON object with the following structure:
      {
        "categoryId": "f1",
        "categoryName": "Joint Bank Statement",
        "startDate": "YYYY-MM-DD",
        "endDate": "YYYY-MM-DD"
      }
      
      If you cannot determine the date, make your best guess based on the document dates or return null for the dates.
      Ensure the output is valid JSON.
    `;

    const parts: any[] = [{ text: prompt }];
    for (const file of files) {
      parts.push({
        inlineData: {
          data: file.base64,
          mimeType: file.type,
        }
      });
    }

    const requestConfig = {
      model: 'gemini-3-flash-preview',
      contents: [
        {
          role: 'user',
          parts: parts
        }
      ],
      config: {
        responseMimeType: 'application/json',
      }
    };

    const response = await ai.models.generateContent(requestConfig as any);

    const resultText = response.text;
    if (!resultText) {
      throw new Error('No response from AI');
    }

    let metadata;
    try {
      metadata = JSON.parse(resultText);
    } catch (e) {
      console.error("Failed to parse JSON from AI:", resultText);
      throw new Error('Invalid JSON response from AI');
    }

    // Step 2: PDF Merging
    const mergedPdf = await PDFDocument.create();

    for (const file of files) {
      if (file.type === 'application/pdf') {
        const pdfBytes = Buffer.from(file.base64, 'base64');
        const pdfDoc = await PDFDocument.load(pdfBytes);
        const copiedPages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      } else if (file.type.startsWith('image/')) {
        const imageBytes = Buffer.from(file.base64, 'base64');
        let image;
        if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
          image = await mergedPdf.embedJpg(imageBytes);
        } else if (file.type === 'image/png') {
          image = await mergedPdf.embedPng(imageBytes);
        }
        
        if (image) {
          const page = mergedPdf.addPage([image.width, image.height]);
          page.drawImage(image, {
            x: 0,
            y: 0,
            width: image.width,
            height: image.height,
          });
        }
      }
    }

    const mergedPdfBytes = await mergedPdf.save();
    const mergedBase64 = Buffer.from(mergedPdfBytes).toString('base64');

    // Step 3: Auto-Renaming
    let startMonthYear = 'Unknown';
    let endMonthYear = 'Unknown';
    
    if (metadata.startDate) {
      const start = new Date(metadata.startDate);
      startMonthYear = start.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    }
    if (metadata.endDate) {
      const end = new Date(metadata.endDate);
      endMonthYear = end.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    }

    const newFileName = `${metadata.categoryName || 'Evidence'} from ${startMonthYear} - ${endMonthYear}.pdf`;

    // Step 4: Auto-Routing (Return to Frontend)
    return NextResponse.json({
      success: true,
      file: {
        name: newFileName,
        base64: mergedBase64,
        type: 'application/pdf',
      },
      metadata: {
        categoryId: metadata.categoryId,
        startDate: metadata.startDate,
        endDate: metadata.endDate,
      }
    });

  } catch (error: any) {
    console.error('Error processing evidence:', error);
    let errorMessage = error.message || 'Failed to process evidence';
    if (errorMessage.includes('API key not valid') || errorMessage.includes('API_KEY_INVALID')) {
      errorMessage = "API Key không hợp lệ. Vui lòng vào Cài đặt (Settings) để cấu hình lại Gemini API Key của bạn.";
    } else if (errorMessage.includes('quota') || errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
      errorMessage = "Hệ thống AI đang bận (hết hạn mức). Vui lòng thử lại sau ít phút hoặc cấu hình API Key riêng của bạn trong Cài đặt.";
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
