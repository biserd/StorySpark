import { GoogleGenAI, Type, Modality } from "@google/genai";
import { ImageSize, Story } from "../types";

// Helper to get a fresh client instance. 
// Important: We must create a new instance to capture any newly selected API key from window.aistudio.
const getAiClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateStory = async (topic: string): Promise<Story> => {
  const ai = getAiClient();
  const prompt = `Write a short children's story about ${topic}. The story should be engaging and suitable for young children. 
  Return the result as a JSON object with a title and an array of 3-5 pages. 
  Each page object must have:
  - 'text': The story text for that page (max 2 sentences).
  - 'imagePrompt': A detailed visual description of the scene for an illustrator, suitable for generating an image.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          pages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                imagePrompt: { type: Type.STRING },
              },
              required: ["text", "imagePrompt"],
            },
          },
        },
        required: ["title", "pages"],
      },
    },
  });

  if (!response.text) {
    throw new Error("No content generated");
  }

  return JSON.parse(response.text) as Story;
};

export const generateStoryImage = async (
  prompt: string, 
  size: ImageSize
): Promise<string | null> => {
  // Handle API Key Selection for paid model
  if (window.aistudio && window.aistudio.openSelectKey) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
    }
  }

  const ai = getAiClient();
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          imageSize: size,
          aspectRatio: "1:1",
        },
      },
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  } catch (error: any) {
    console.error("Image generation failed:", error);
    // Check for specific error requiring key selection
    if (error.message?.includes("Requested entity was not found") && window.aistudio) {
       await window.aistudio.openSelectKey();
       // Retry once could be implemented here, but for simplicity we'll let the user try again
    }
    throw error;
  }

  return null;
};

export const generateSpeech = async (text: string): Promise<string | null> => {
  const ai = getAiClient();
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this story cheerfully: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Puck' }, // Engaging voice for kids
          },
        },
      },
    });

    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return audioData || null;
  } catch (error) {
    console.error("TTS failed:", error);
    throw error;
  }
};

export const sendChatMessage = async (message: string, history: {role: string, parts: [{text: string}]}[]): Promise<string> => {
  const ai = getAiClient();
  const chat = ai.chats.create({
    model: 'gemini-3-pro-preview',
    history: history,
    config: {
      systemInstruction: "You are a friendly, enthusiastic robot companion for children. Keep answers short, simple, and fun.",
    },
  });

  const result = await chat.sendMessage({ message });
  return result.text || "I didn't quite catch that, friend!";
};