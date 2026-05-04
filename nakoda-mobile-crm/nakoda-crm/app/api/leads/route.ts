import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthFromRequest } from '@/lib/auth';
import { Customer } from '@/models/Customer';
import { Message, Conversation } from '@/models/Message';

export async function GET(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');
  const status = searchParams.get('status');
  const desk = searchParams.get('desk');
  const temperature = searchParams.get('temperature');
  const search = searchParams.get('search');
  const phoneNumber = searchParams.get('phoneNumber');

  // If fetching a specific chat
  if (phoneNumber) {
    const customer = await Customer.findOne({ phoneNumber });
    const messages = await Message.find({ phoneNumber })
      .sort({ timestamp: 1 })
      .limit(200);
    const conversation = await Conversation.findOne({ phoneNumber });
    return NextResponse.json({ customer, messages, conversation });
  }

  // Build query
  const query: Record<string, unknown> = {};

  // Role-based filtering: sales staff only see their desk
  if (auth.role !== 'admin') {
    const deskMap: Record<string, string> = {
      sales_1: 'power_charging',
      sales_2: 'audio_protection',
      sales_3: 'oem_key_accounts',
    };
    query.assignedDesk = deskMap[auth.role];
  }

  if (status) query.status = status;
  if (desk && auth.role === 'admin') query.assignedDesk = desk;
  if (temperature) query.leadTemperature = temperature;
  if (search) {
    query.$or = [
      { whatsappName: { $regex: search, $options: 'i' } },
      { ownerName: { $regex: search, $options: 'i' } },
      { shopName: { $regex: search, $options: 'i' } },
      { phoneNumber: { $regex: search, $options: 'i' } },
    ];
  }

  const total = await Customer.countDocuments(query);
  const customers = await Customer.find(query)
    .sort({ lastMessageAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  // Attach unread counts
  const phones = customers.map((c) => c.phoneNumber);
  const conversations = await Conversation.find({ phoneNumber: { $in: phones } });
  const convMap = Object.fromEntries(conversations.map((c) => [c.phoneNumber, c]));

  const enriched = customers.map((c) => ({
    ...c.toObject(),
    unreadCount: convMap[c.phoneNumber]?.unreadCount || 0,
    botActive: convMap[c.phoneNumber]?.botActive ?? true,
    stage: convMap[c.phoneNumber]?.stage || 'greeting',
  }));

  // Stats for dashboard
  const stats = auth.role === 'admin' ? await getAdminStats() : null;

  return NextResponse.json({
    customers: enriched,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    stats,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();

  const body = await req.json();
  const { phoneNumber, updates, conversationUpdates } = body;

  if (!phoneNumber) return NextResponse.json({ error: 'phoneNumber required' }, { status: 400 });

  const customer = await Customer.findOneAndUpdate({ phoneNumber }, updates, { new: true });

  if (conversationUpdates) {
    await Conversation.findOneAndUpdate({ phoneNumber }, conversationUpdates);
  }

  // Reset unread count when staff views chat
  if (updates?.status === 'active' || body.markRead) {
    await Conversation.findOneAndUpdate({ phoneNumber }, { unreadCount: 0 });
  }

  return NextResponse.json({ customer });
}

async function getAdminStats() {
  const [total, hot, warm, cold, pending, handedOff, newToday] = await Promise.all([
    Customer.countDocuments(),
    Customer.countDocuments({ leadTemperature: 'hot' }),
    Customer.countDocuments({ leadTemperature: 'warm' }),
    Customer.countDocuments({ leadTemperature: 'cold' }),
    Customer.countDocuments({ status: 'pending_handoff' }),
    Customer.countDocuments({ isHandedOff: true }),
    Customer.countDocuments({
      createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    }),
  ]);

  const deskStats = await Customer.aggregate([
    { $group: { _id: '$assignedDesk', count: { $sum: 1 } } },
  ]);

  return {
    total,
    hot,
    warm,
    cold,
    pending,
    handedOff,
    newToday,
    byDesk: deskStats,
  };
}
