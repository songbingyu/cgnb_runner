
import { GoogleGenAI, Type } from "@google/genai";
import { Distance, Method, TrainingPlan } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generatePlan(
  distance: Distance,
  targetTime: string,
  method: Method
): Promise<TrainingPlan> {
  const prompt = `
    请作为一名顶级的跑步教练，为我设计一个针对 ${distance} 项目的训练课表。
    我的目标完赛时间是 ${targetTime}。
    请使用 ${method} 理论进行设计。
    
    如果是汉森训练法，请强调累积疲劳和“最后的10公里”理念。
    如果是丹尼尔斯训练法，请基于目标时间推算 VDOT，并给出具体的 E/M/T/I/R 配速。
    
    输出必须是一个 JSON 格式的 4 周阶段性课表（作为示例），包含：
    1. 标题
    2. 目标项目和目标时间
    3. 配速参考表
    4. 每一周的详细安排（周一至周日）
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          distance: { type: Type.STRING },
          targetTime: { type: Type.STRING },
          method: { type: Type.STRING },
          keyPaces: {
            type: Type.OBJECT,
            properties: {
              easy: { type: Type.STRING },
              marathon: { type: Type.STRING },
              threshold: { type: Type.STRING },
              interval: { type: Type.STRING },
            },
            required: ["easy", "marathon", "threshold", "interval"],
          },
          weeks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                weekNumber: { type: Type.NUMBER },
                weeklySummary: { type: Type.STRING },
                days: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      day: { type: Type.STRING },
                      type: { type: Type.STRING },
                      description: { type: Type.STRING },
                      pace: { type: Type.STRING },
                      distance: { type: Type.STRING },
                    },
                    required: ["day", "type", "description", "pace"],
                  },
                },
              },
              required: ["weekNumber", "days", "weeklySummary"],
            },
          },
        },
        required: ["title", "distance", "targetTime", "method", "weeks", "keyPaces"],
      },
    },
  });

  return JSON.parse(response.text);
}
