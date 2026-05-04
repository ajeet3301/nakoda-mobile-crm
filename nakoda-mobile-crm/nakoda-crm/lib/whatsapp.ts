import axios from 'axios';

const WHATSAPP_API_URL = 'https://graph.facebook.com/v20.0';
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

export async function sendTextMessage(to: string, text: string): Promise<void> {
  await axios.post(
    `${WHATSAPP_API_URL}/${PHONE_NUMBER_ID}/messages`,
    {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: { preview_url: false, body: text },
    },
    {
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    }
  );
}

export async function sendDocumentMessage(
  to: string,
  documentUrl: string,
  caption: string,
  filename: string
): Promise<void> {
  await axios.post(
    `${WHATSAPP_API_URL}/${PHONE_NUMBER_ID}/messages`,
    {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'document',
      document: {
        link: documentUrl,
        caption,
        filename,
      },
    },
    {
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    }
  );
}

export async function sendTemplateMessage(
  to: string,
  templateName: string,
  languageCode: string = 'en',
  components: object[] = []
): Promise<void> {
  await axios.post(
    `${WHATSAPP_API_URL}/${PHONE_NUMBER_ID}/messages`,
    {
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: templateName,
        language: { code: languageCode },
        components,
      },
    },
    {
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    }
  );
}

export async function markMessageRead(messageId: string): Promise<void> {
  await axios.post(
    `${WHATSAPP_API_URL}/${PHONE_NUMBER_ID}/messages`,
    {
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: messageId,
    },
    {
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    }
  );
}

export async function downloadMedia(mediaId: string): Promise<{ url: string; mimeType: string }> {
  const response = await axios.get(`${WHATSAPP_API_URL}/${mediaId}`, {
    headers: { Authorization: `Bearer ${ACCESS_TOKEN}` },
  });
  return { url: response.data.url, mimeType: response.data.mime_type };
}

export function extractMessageData(body: WhatsAppWebhookBody): IncomingMessage | null {
  const entry = body.entry?.[0];
  const change = entry?.changes?.[0];
  const value = change?.value;

  if (!value?.messages?.[0]) return null;

  const message = value.messages[0];
  const contact = value.contacts?.[0];

  let text = '';
  let mediaId: string | undefined;
  let mediaType: string | undefined;

  switch (message.type) {
    case 'text':
      text = message.text?.body || '';
      break;
    case 'image':
      mediaId = message.image?.id;
      mediaType = 'image';
      text = message.image?.caption || '[Image sent]';
      break;
    case 'document':
      mediaId = message.document?.id;
      mediaType = 'document';
      text = message.document?.caption || `[Document: ${message.document?.filename}]`;
      break;
    case 'audio':
      mediaId = message.audio?.id;
      mediaType = 'audio';
      text = '[Voice message]';
      break;
    default:
      text = `[${message.type} message]`;
  }

  return {
    messageId: message.id,
    from: message.from,
    timestamp: parseInt(message.timestamp) * 1000,
    text,
    mediaId,
    mediaType,
    contactName: contact?.profile?.name || 'Unknown',
    phoneNumber: message.from,
  };
}

export interface IncomingMessage {
  messageId: string;
  from: string;
  timestamp: number;
  text: string;
  mediaId?: string;
  mediaType?: string;
  contactName: string;
  phoneNumber: string;
}

export interface WhatsAppWebhookBody {
  object: string;
  entry: {
    id: string;
    changes: {
      value: {
        messaging_product: string;
        metadata: { display_phone_number: string; phone_number_id: string };
        contacts?: { profile: { name: string }; wa_id: string }[];
        messages?: {
          id: string;
          from: string;
          timestamp: string;
          type: string;
          text?: { body: string };
          image?: { id: string; caption?: string };
          document?: { id: string; caption?: string; filename?: string };
          audio?: { id: string };
          [key: string]: unknown;
        }[];
      };
      field: string;
    }[];
  }[];
}
