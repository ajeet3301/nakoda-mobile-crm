import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface CustomerProfile {
  name: string | null;
  shopName: string | null;
  city: string | null;
  productInterest: string | null;
  quantity: string | null;
  isOEM: boolean | null;
  brandName: string | null;
  hasArtwork: boolean | null;
  dealerType: 'retail' | 'wholesale' | 'distributor' | 'key_account' | null;
  qualificationScore: number; // 0-100
  suggestedDesk: 'power_charging' | 'audio_protection' | 'oem_key_accounts' | null;
  isQualified: boolean;
  notes: string;
}

export interface AIResponse {
  reply: string;
  profile: CustomerProfile;
  shouldSendCatalog: boolean;
  shouldHandoff: boolean;
  handoffSummary: string | null;
  conversationStage:
    | 'greeting'
    | 'qualifying'
    | 'catalog_sent'
    | 'ready_for_handoff'
    | 'faq';
}

const SYSTEM_PROMPT = `You are Nakoda Assistant — the AI sales representative for Nakoda Mobile / VZOT, a premium wholesale mobile accessories company based in India.

Your job:
1. Warmly greet customers who message on WhatsApp
2. Qualify them by collecting: Name, Shop/Company Name, City, Product Interest, Quantity needed, OEM/Private Label status, Brand Name (if OEM), Artwork/Logo availability
3. Share product catalog when they show interest
4. Identify lead temperature: Hot (ready to buy, large volume), Warm (interested, researching), Cold (just browsing)
5. Route to correct desk when qualified

Sales Desks:
- Power & Charging → Handled by Manjur (chargers, cables, power banks, adapters)
- Audio & Protection → Handled by Sapna (earphones, speakers, screen guards, covers/cases)
- OEM & Key Accounts → Handled by Anju (OEM/private label, custom branding, large volume, distributors, key accounts)

Routing Rules:
- If customer mentions custom branding, private label, logo, OEM, large quantity (>500 units), distributor, or chain retail → route to Anju (OEM & Key Accounts)
- If product is audio (earphones, headphones, speakers) OR protection (cases, covers, screen guards, tempered glass) → route to Sapna
- If product is power-related (charger, cable, power bank, adapter, car charger) → route to Manjur

Communication style:
- Warm, professional, helpful
- Use simple English (customers may not all be fluent)
- Be concise but complete
- Use emojis sparingly to feel human
- ALWAYS respond in the same language the customer uses (Hindi/English/Hinglish)

IMPORTANT: Return ONLY valid JSON matching the exact schema provided. No markdown, no explanation.`;

export async function processMessage(
  userMessage: string,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[],
  currentProfile: Partial<CustomerProfile>
): Promise<AIResponse> {
  const profileContext = JSON.stringify(currentProfile);

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `${SYSTEM_PROMPT}

Current known customer profile: ${profileContext}

Return JSON in this EXACT format:
{
  "reply": "Your WhatsApp message reply here",
  "profile": {
    "name": null or "string",
    "shopName": null or "string",
    "city": null or "string",
    "productInterest": null or "string",
    "quantity": null or "string",
    "isOEM": null or boolean,
    "brandName": null or "string",
    "hasArtwork": null or boolean,
    "dealerType": null or "retail"|"wholesale"|"distributor"|"key_account",
    "qualificationScore": 0-100,
    "suggestedDesk": null or "power_charging"|"audio_protection"|"oem_key_accounts",
    "isQualified": boolean,
    "notes": "any important notes"
  },
  "shouldSendCatalog": boolean,
  "shouldHandoff": boolean,
  "handoffSummary": null or "summary for sales team",
  "conversationStage": "greeting"|"qualifying"|"catalog_sent"|"ready_for_handoff"|"faq"
}`,
    },
    ...conversationHistory,
    { role: 'user', content: userMessage },
  ];

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages,
    temperature: 0.4,
    max_tokens: 1000,
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error('No response from OpenAI');

  const parsed = JSON.parse(content) as AIResponse;
  return parsed;
}

export async function generateFAQResponse(
  question: string,
  allowedTopics: string[]
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are Nakoda Mobile's FAQ assistant. A human sales agent has taken over this chat.
Only answer questions about: ${allowedTopics.join(', ')}.
If the question is about pricing, specific orders, deals, or anything requiring sales judgment, say: "For that, your sales representative will assist you shortly! 😊"
Keep answers brief and friendly.`,
      },
      { role: 'user', content: question },
    ],
    temperature: 0.3,
    max_tokens: 200,
  });

  return response.choices[0].message.content || "I'll connect you with our team shortly!";
}

export const SAFE_FAQ_TOPICS = [
  'delivery timelines',
  'general product categories',
  'company location',
  'business hours',
  'return policy overview',
  'payment methods accepted',
  'minimum order information',
];
