import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { extractMessageData, sendTextMessage, sendDocumentMessage, markMessageRead } from '@/lib/whatsapp';
import { processMessage, generateFAQResponse, SAFE_FAQ_TOPICS } from '@/lib/ai-sales';
import { Customer } from '@/models/Customer';
import { Message, Conversation } from '@/models/Message';

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'nakoda_webhook_verify_token_2024';
const CATALOG_URL = process.env.CATALOG_PDF_URL || '';

// ---- GET: Meta webhook verification ----
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('[Webhook] Verification successful');
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

// ---- POST: Receive messages ----
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Always return 200 immediately to Meta (prevents retries)
  // Process async after returning
  processWebhook(body as Parameters<typeof extractMessageData>[0]).catch((err) =>
    console.error('[Webhook] Processing error:', err)
  );

  return NextResponse.json({ status: 'ok' }, { status: 200 });
}

async function processWebhook(body: Parameters<typeof extractMessageData>[0]) {
  const incoming = extractMessageData(body);
  if (!incoming) return; // Not a message event (could be status update)

  await connectDB();

  // ---- DEDUPLICATION: Check if already processed ----
  const existing = await Message.findOne({ whatsappMessageId: incoming.messageId });
  if (existing) {
    console.log(`[Webhook] Duplicate message ${incoming.messageId} — skipped`);
    return;
  }

  // Mark as read on WhatsApp
  try {
    await markMessageRead(incoming.messageId);
  } catch (e) {
    console.warn('[Webhook] Could not mark message as read:', e);
  }

  // ---- Save inbound message ----
  await Message.create({
    whatsappMessageId: incoming.messageId,
    phoneNumber: incoming.phoneNumber,
    direction: 'inbound',
    sender: 'customer',
    senderName: incoming.contactName,
    text: incoming.text,
    mediaId: incoming.mediaId,
    mediaType: incoming.mediaType,
    timestamp: new Date(incoming.timestamp),
  });

  // ---- Upsert customer record ----
  let customer = await Customer.findOne({ phoneNumber: incoming.phoneNumber });
  if (!customer) {
    customer = await Customer.create({
      phoneNumber: incoming.phoneNumber,
      whatsappName: incoming.contactName,
      status: 'new',
      lastMessageAt: new Date(),
    });
  } else {
    customer.lastMessageAt = new Date();
    if (customer.whatsappName === 'Unknown' && incoming.contactName !== 'Unknown') {
      customer.whatsappName = incoming.contactName;
    }
    await customer.save();
  }

  // ---- Get/create conversation ----
  let conversation = await Conversation.findOne({ phoneNumber: incoming.phoneNumber });
  if (!conversation) {
    conversation = await Conversation.create({
      phoneNumber: incoming.phoneNumber,
      botActive: true,
      stage: 'greeting',
      aiContext: [],
    });
  }

  conversation.unreadCount = (conversation.unreadCount || 0) + 1;
  conversation.lastActivity = new Date();

  // ---- Route based on handoff status ----
  if (conversation.botActive) {
    await handleBotFlow(incoming, customer, conversation);
  } else {
    await handleHybridMode(incoming, customer, conversation);
  }

  await conversation.save();
}

async function handleBotFlow(
  incoming: ReturnType<typeof extractMessageData> & object,
  customer: InstanceType<typeof Customer>,
  conversation: InstanceType<typeof Conversation>
) {
  if (!incoming) return;
  try {
    // Build profile from customer
    const currentProfile = {
      name: customer.ownerName,
      shopName: customer.shopName,
      city: customer.city,
      productInterest: customer.productInterest,
      quantity: customer.quantity,
      isOEM: customer.isOEM,
      brandName: customer.brandName,
      hasArtwork: customer.hasArtwork,
      dealerType: customer.dealerType,
      qualificationScore: customer.qualificationScore,
    };

    // Keep context to last 10 exchanges (20 messages)
    const context = conversation.aiContext.slice(-20);

    const aiResponse = await processMessage(incoming.text, context, currentProfile);

    // Update conversation context
    conversation.aiContext.push(
      { role: 'user', content: incoming.text },
      { role: 'assistant', content: aiResponse.reply }
    );
    conversation.stage = aiResponse.conversationStage;

    // Update customer profile with new data
    const p = aiResponse.profile;
    if (p.name) customer.ownerName = p.name;
    if (p.shopName) customer.shopName = p.shopName;
    if (p.city) customer.city = p.city;
    if (p.productInterest) customer.productInterest = p.productInterest;
    if (p.quantity) customer.quantity = p.quantity;
    if (p.isOEM !== null && p.isOEM !== undefined) customer.isOEM = p.isOEM;
    if (p.brandName) customer.brandName = p.brandName;
    if (p.hasArtwork !== null && p.hasArtwork !== undefined) customer.hasArtwork = p.hasArtwork;
    if (p.dealerType) customer.dealerType = p.dealerType;
    if (p.qualificationScore > customer.qualificationScore) {
      customer.qualificationScore = p.qualificationScore;
    }
    if (p.suggestedDesk) {
      customer.assignedDesk = p.suggestedDesk;
      conversation.assignedDesk = p.suggestedDesk;
    }
    if (p.notes) customer.notes = p.notes;

    // Send text reply
    await sendTextMessage(incoming.phoneNumber, aiResponse.reply);
    await saveOutboundMessage(incoming.phoneNumber, aiResponse.reply, 'bot');

    // Send catalog if requested
    if (aiResponse.shouldSendCatalog && !customer.catalogSent && CATALOG_URL) {
      await sendDocumentMessage(
        incoming.phoneNumber,
        CATALOG_URL,
        '📖 Here is our latest Nakoda Mobile product catalog. Browse through our complete range!',
        'Nakoda-Mobile-Catalog.pdf'
      );
      customer.catalogSent = true;
      await saveOutboundMessage(
        incoming.phoneNumber,
        '[Catalog PDF sent]',
        'bot'
      );
    }

    // Handle handoff
    if (aiResponse.shouldHandoff) {
      customer.status = 'pending_handoff';
      customer.isHandedOff = true;
      customer.handoffAt = new Date();
      customer.handoffSummary = aiResponse.handoffSummary;
      conversation.botActive = false;
      conversation.assignedTo = mapDeskToStaff(customer.assignedDesk);

      // Notify sales staff (internal notification via DB — portal polls this)
      console.log(`[Handoff] Customer ${incoming.phoneNumber} routed to ${customer.assignedDesk}`);
    } else {
      customer.status = 'ai_qualifying';
    }

    await customer.save();
  } catch (err) {
    console.error('[Bot] AI processing failed:', err);
    // Fallback message
    await sendTextMessage(
      incoming.phoneNumber,
      "Thank you for your message! 🙏 Our team will get back to you shortly. For urgent queries, please mention your requirement in detail."
    );
  }
}

async function handleHybridMode(
  incoming: ReturnType<typeof extractMessageData> & object,
  customer: InstanceType<typeof Customer>,
  conversation: InstanceType<typeof Conversation>
) {
  if (!incoming) return;
  // Bot is paused but handles safe FAQs
  const text = incoming.text.toLowerCase();
  const faqKeywords = ['delivery', 'return', 'hours', 'location', 'payment', 'time', 'address', 'when', 'where', 'how long'];
  const isFAQ = faqKeywords.some((k) => text.includes(k));

  if (isFAQ) {
    try {
      const faqReply = await generateFAQResponse(incoming.text, SAFE_FAQ_TOPICS);
      await sendTextMessage(incoming.phoneNumber, faqReply);
      await saveOutboundMessage(incoming.phoneNumber, faqReply, 'bot');
    } catch {
      console.warn('[Hybrid] FAQ generation failed');
    }
  }
  // Otherwise, just save the message and let human handle it
  // Portal will show unread count increase
}

async function saveOutboundMessage(phoneNumber: string, text: string, sender: string) {
  const msgId = `out_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  await Message.create({
    whatsappMessageId: msgId,
    phoneNumber,
    direction: 'outbound',
    sender,
    senderName: sender === 'bot' ? 'Nakoda AI' : 'Sales Team',
    text,
    timestamp: new Date(),
  });
}

function mapDeskToStaff(desk: string | null): string {
  switch (desk) {
    case 'power_charging': return 'sales_1'; // Manjur
    case 'audio_protection': return 'sales_2'; // Sapna
    case 'oem_key_accounts': return 'sales_3'; // Anju
    default: return 'sales_1';
  }
}
