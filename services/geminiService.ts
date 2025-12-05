import { GoogleGenAI, Type, Schema } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Define the response schema for item analysis
const itemAnalysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "A catchy, short title for the item." },
    description: { type: Type.STRING, description: "A detailed description of the item based on visual cues (color, material, probable usage)." },
    category: { 
      type: Type.STRING, 
      enum: ['Electronics', 'Fashion', 'Home', 'Sports', 'Books', 'Other'],
      description: "The most fitting category for the item."
    },
    condition: {
      type: Type.STRING,
      enum: ['New', 'Like New', 'Good', 'Fair', 'Poor'],
      description: "Estimated condition based on visual wear and tear."
    },
    isSafe: { type: Type.BOOLEAN, description: "False if the image contains weapons, drugs, nudity, or prohibited items. True otherwise." },
    safetyReason: { type: Type.STRING, description: "Reason if isSafe is false." }
  },
  required: ["title", "description", "category", "condition", "isSafe"],
};

export const analyzeItemImage = async (base64Image: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: "Analyze this image for a peer-to-peer bartering app. Identify the item, suggest a title, description, category, and condition. Ensure it is safe to list."
          }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: itemAnalysisSchema,
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};
