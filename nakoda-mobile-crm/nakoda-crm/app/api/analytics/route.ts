import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthFromRequest, requireRole } from '@/lib/auth';
import { Customer } from '@/models/Customer';
import { Message } from '@/models/Message';

export async function GET(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!requireRole(auth, ['admin'])) {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  await connectDB();

  const { searchParams } = new URL(req.url);
  const range = searchParams.get('range') || '7d';

  const days = range === '30d' ? 30 : range === '90d' ? 90 : 7;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  // Daily new leads
  const dailyLeads = await Customer.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
        hot: { $sum: { $cond: [{ $eq: ['$leadTemperature', 'hot'] }, 1, 0] } },
        warm: { $sum: { $cond: [{ $eq: ['$leadTemperature', 'warm'] }, 1, 0] } },
        cold: { $sum: { $cond: [{ $eq: ['$leadTemperature', 'cold'] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Message volume by day
  const dailyMessages = await Message.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        total: { $sum: 1 },
        inbound: { $sum: { $cond: [{ $eq: ['$direction', 'inbound'] }, 1, 0] } },
        outbound: { $sum: { $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0] } },
        botSent: { $sum: { $cond: [{ $eq: ['$sender', 'bot'] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Conversion funnel
  const [
    totalLeads, qualified, handedOff, active, closed
  ] = await Promise.all([
    Customer.countDocuments({ createdAt: { $gte: since } }),
    Customer.countDocuments({ createdAt: { $gte: since }, qualificationScore: { $gte: 40 } }),
    Customer.countDocuments({ createdAt: { $gte: since }, isHandedOff: true }),
    Customer.countDocuments({ createdAt: { $gte: since }, status: 'active' }),
    Customer.countDocuments({ createdAt: { $gte: since }, status: 'closed' }),
  ]);

  // Desk performance
  const deskPerf = await Customer.aggregate([
    { $match: { createdAt: { $gte: since }, assignedDesk: { $ne: null } } },
    {
      $group: {
        _id: '$assignedDesk',
        total: { $sum: 1 },
        hot: { $sum: { $cond: [{ $eq: ['$leadTemperature', 'hot'] }, 1, 0] } },
        closed: { $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] } },
        avgScore: { $avg: '$qualificationScore' },
      },
    },
  ]);

  // City distribution (top 10)
  const cityDist = await Customer.aggregate([
    { $match: { city: { $ne: null } } },
    { $group: { _id: '$city', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  // Product interest (top 10)
  const productDist = await Customer.aggregate([
    { $match: { productInterest: { $ne: null } } },
    { $group: { _id: '$productInterest', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  // OEM vs non-OEM
  const oemSplit = await Customer.aggregate([
    { $match: { isOEM: { $ne: null } } },
    { $group: { _id: '$isOEM', count: { $sum: 1 } } },
  ]);

  return NextResponse.json({
    range,
    since: since.toISOString(),
    dailyLeads,
    dailyMessages,
    funnel: { totalLeads, qualified, handedOff, active, closed },
    deskPerf,
    cityDist,
    productDist,
    oemSplit,
  });
}
