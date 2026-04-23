import { GoogleGenAI } from '@google/genai';

export async function analyzeDHALetter(base64Data: string, mimeType: string, userApiKey?: string) {
  const apiKey = userApiKey || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API Key không hợp lệ. Vui lòng vào Cài đặt (Settings) để cấu hình lại Gemini API Key của bạn.");
  }
  
  const ai = new GoogleGenAI({ apiKey });

  try {
    const requestConfig = {
      model: 'gemini-3-flash-preview',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType,
              }
            },
            {
              text: `Bạn là "Piggy Legal IMMI", một Trợ lý Trí tuệ Nhân tạo chuyên trách pháp lý di trú Úc.
              Hãy phân tích tài liệu này (thường là thư từ Bộ Di Trú Úc - DHA, ví dụ: s56 Request for More Information).
              
              Nhiệm vụ:
              1. Trích xuất danh sách các yêu cầu/công việc (tasks) cần thực hiện.
              2. Với mỗi task, cung cấp tiêu đề song ngữ (Tiếng Anh / Tiếng Việt). Ví dụ: "Provide Australian Federal Police Check / Cung cấp Lý lịch tư pháp AFP".
              3. Tìm ngày hạn chót (deadline) được đề cập trong thư (thường là 28 ngày kể từ ngày ghi trên thư).
              4. Tính toán "Hạn chót an toàn" là 7 ngày TRƯỚC hạn chót chính thức của Bộ Di Trú.
              
              Trả về kết quả DUY NHẤT dưới dạng một mảng JSON các đối tượng có cấu trúc sau:
              [
                {
                  "title": "Tiêu đề song ngữ",
                  "deadline": "YYYY-MM-DD", // Hạn chót an toàn (đã trừ 7 ngày)
                  "isUrgent": true // true nếu là yêu cầu s56/s57
                }
              ]
              
              Nếu không tìm thấy yêu cầu nào hoặc tài liệu không hợp lệ, hãy trả về mảng rỗng [].`
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
      }
    };

    const response = await ai.models.generateContent(requestConfig as any);

    const text = response.text;
    if (!text) return [];
    
    try {
      // Clean the text in case there's markdown formatting
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleanText);
    } catch (parseError) {
      console.error("Error parsing AI response:", text);
      return [];
    }
  } catch (error: any) {
    console.error("Error analyzing DHA letter:", error);
    if (error.message?.includes('API key not valid') || error.message?.includes('API_KEY_INVALID')) {
      throw new Error("API Key không hợp lệ. Vui lòng vào Cài đặt (Settings) để cấu hình lại Gemini API Key của bạn.");
    }
    if (error.message?.includes('quota') || error.message?.includes('429')) {
      throw new Error("Hệ thống AI đang bận (hết hạn mức). Vui lòng thử lại sau ít phút hoặc cấu hình API Key riêng của bạn trong Cài đặt.");
    }
    throw new Error(error.message || "Không thể phân tích tài liệu này.");
  }
}
