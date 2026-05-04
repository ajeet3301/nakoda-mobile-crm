import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { sendTextMessage } from '@/lib/whatsapp';
import { getAuthFromRequest } from '@/lib/auth';
import { Message, Conversation } from '@/models/Message';
import { Customer } from '@/models/Customer';

export async function POST(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { phoneNumber, text } = await req.json();
  if (!phoneNumber || !text) {
    return NextResponse.json({ error: 'phoneNumber and text required' }, { status: 400 });
  }

  await connectDB();

  try {
    await sendTextMessage(phoneNumber, text);

    const msgId = `portal_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    await Message.create({
      whatsappMessageId: msgId,
      phoneNumber,
      direction: 'outbound',
      sender: auth.role,
      senderName: auth.name,
      text,
      timestamp: new Date(),
    });

    // Update conversation last activity
    await Conversation.findOneAndUpdate(
      { phoneNumber },
      { lastActivity: new Date(), botActive: false }
    );

    // Update customer status to active
    await Customer.findOneAndUpdate(
      { phoneNumber },
      { status: 'active', lastMessageAt: new Date() }
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[Send Message]', err);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}
