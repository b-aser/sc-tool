import axios from 'axios';
import { config } from '../config';

interface ClaudeMessage {
  role: 'user' | 'assistant';
  content: string;
}

export class ClaudeApi {
  private apiKey: string;
  private apiUrl = 'https://api.anthropic.com/v1/messages';

  constructor() {
    this.apiKey = config.claudeApiKey;
    if (!this.apiKey) {
      throw new Error('CLAUDE_API_KEY not configured');
    }
  }

  async sendPrompt(prompt: string, maxTokens: number = 1500): Promise<string> {
    try {
      const response = await axios.post(
        this.apiUrl,
        {
          model: 'claude-3-sonnet-20240229',
          max_tokens: maxTokens,
          messages: [{ role: 'user', content: prompt }]
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01'
          }
        }
      );

      return response.data.content[0].text;
    } catch (error) {
      console.error('Claude API error:', error);
      throw new Error('Failed to communicate with Claude API');
    }
  }

  async processFile(base64Data: string, mimeType: string, prompt: string, maxTokens: number = 8000): Promise<string> {
    try {
      const content = mimeType === 'application/pdf' 
        ? {
            type: 'document',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: base64Data
            }
          }
        : {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mimeType,
              data: base64Data
            }
          };

      const response = await axios.post(
        this.apiUrl,
        {
          model: 'claude-3-sonnet-20240229',
          max_tokens: maxTokens,
          messages: [
            {
              role: 'user',
              content: [content, { type: 'text', text: prompt }]
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01'
          }
        }
      );

      return response.data.content[0].text;
    } catch (error) {
      console.error('Claude file processing error:', error);
      throw new Error('Failed to process file with Claude');
    }
  }

  async generateProgressNote(data: GenerateNoteRequest, client: any, history: any[]): Promise<GenerateNoteResponse> {
    const histText = history.length > 0 
      ? history.map(s => `Date: ${s.date}\nNarrative: ${s.narrative}`).join('\n---\n')
      : 'No previous notes.';

    const prompt = `You are Brook, an experienced NDIS Support Coordinator (SC) writing audit-ready progress notes in Australian English.
Use NDIS Support Coordination jargon freely: e.g. SIL, SDA, STA, AT, NDIA, LAC, plan review, plan reassessment.

PARTICIPANT: ${client.name} | NDIS: ${client.ndisNumber || 'N/A'} | DOB: ${client.dob || 'N/A'}
PLAN GOALS: ${client.planGoals || 'Not specified'}
DATE: ${data.date} | DURATION: ${data.duration} mins
DESCRIPTION: ${data.description}
PREVIOUS: ${histText}

RULES: Australian English spelling ONLY. No time/duration mention. No repeats from previous notes. SC (Brook) perspective.
Return ONLY JSON: {"goalsIdentified":"...","actionsIdentified":"...","title":"max 5 words","summary":"exactly 2 sentences","dap":{"data":"...","assessment":"...","plan":"..."},"narrative":"one professional paragraph"}`;

    const raw = await this.sendPrompt(prompt, 1500);
    return JSON.parse(this.cleanJson(raw));
  }

  async checkForRepeats(newNarrative: string, pastNotes: any[]): Promise<Repeat[]> {
    if (pastNotes.length === 0) return [];

    const prompt = `Check for repeated work.
NEW: ${newNarrative}
PAST:
${pastNotes.map(s => `[${s.date}]: ${s.narrative}`).join('\n\n')}
Return ONLY JSON array: [{"text":"...","previousDate":"YYYY-MM-DD"}]`;

    const raw = await this.sendPrompt(prompt, 600);
    return JSON.parse(this.cleanJson(raw));
  }

  async extractBudgetFromStatement(text: string): Promise<Partial<BudgetItem>[]> {
    const prompt = `Extract budget utilisation from this text. Return ONLY JSON array: [{"category":"...","used":number}]
TEXT: ${text}`;

    const raw = await this.sendPrompt(prompt, 600);
    return JSON.parse(this.cleanJson(raw));
  }

  async scanNotesForTasks(notes: any[], existingTasks: string[]): Promise<Partial<Task>[]> {
    const prompt = `Review NDIS SC notes for pending follow-ups.
NOTES:
${notes.slice(-10).map(s => `[${s.date}]: ${s.narrative}`).join('\n\n')}
EXISTING: ${existingTasks.join(', ') || 'None'}
Return ONLY JSON array: [{"task":"...","priority":"high|medium|low","source":"Progress Notes","reason":"..."}]`;

    const raw = await this.sendPrompt(prompt, 800);
    return JSON.parse(this.cleanJson(raw));
  }

  async bulkParseNotes(text: string, clientName: string): Promise<any[]> {
    const prompt = `You are an expert at parsing bulk NDIS progress notes. Separate EACH individual note.
PARTICIPANT: ${clientName}
TEXT TO PARSE:
${text}

RULES:
- Identify EACH separate note. Look for date changes, separators, headers.
- DATE: Extract in YYYY-MM-DD format. Input dates are AUSTRALIAN format DD/MM/YYYY.
- DURATION: Look for hours like "3.75H", "1.5 hrs". Convert to MINUTES.
- Keep description SHORT (max 100 words).
- Keep summary to exactly 2 SHORT sentences.
- Keep narrative to 1 SHORT paragraph in Australian English.
- Title max 5 words.

Return ONLY: [{"date":"YYYY-MM-DD","duration_mins":60,"title":"brief","description":"brief","summary":"2 short sentences","narrative":"1 short paragraph"}]`;

    const raw = await this.sendPrompt(prompt, 8000);
    return JSON.parse(this.cleanJson(raw));
  }

  async processDocument(text: string, type: string): Promise<any> {
    const prompt = `You are an NDIS Support Coordinator's assistant. Extract structured info from this ${type} document.
Return ONLY valid JSON: {
  "summary":"2-3 sentences",
  "keyInfo":["point"],
  "budgetItems":[{"category":"name","supportPurpose":"brief","totalFunded":0,"used":0,"remaining":0,"whatItCanBeUsedFor":"brief","recommendedSupports":"brief"}],
  "recommendedTasks":[{"task":"action","priority":"high","source":"${type}","reason":"brief"}]
}
RULES: SHORT strings. Extract ACTUAL dollar figures. Include ALL budget categories. ONLY JSON.

DOCUMENT:
${text}`;

    const raw = await this.sendPrompt(prompt, 8000);
    return JSON.parse(this.cleanJson(raw));
  }

  private cleanJson(raw: string): string {
    return raw.replace(/```json|```/g, '').trim();
  }
}

export const claudeApi = new ClaudeApi();