import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  console.warn('⚠️  Warning: OpenAI API key not configured');
}

export const openai = apiKey
  ? new OpenAI({ apiKey })
  : null;

export default openai;
