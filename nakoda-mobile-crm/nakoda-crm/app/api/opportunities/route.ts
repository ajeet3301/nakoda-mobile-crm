import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthFromRequest } from '@/lib/auth';
import { Opportunity } from '@/models/Staff';

export async function GET(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(req.url);
  const stage = searchParams.get('stage');
  const assignedTo = searchParams.get('assignedTo');

  const query: Record<string, unknown> = {};
  if (auth.role !== 'admin') query.assignedTo = auth.role;
  else if (assignedTo) query.assignedTo = assignedTo;
  if (stage) query.stage = stage;

  const opportunities = await Opportunity.find(query)
    .sort({ createdAt: -1 })
    .limit(100);

  // Pipeline summary
  const pipeline = await Opportunity.aggregate([
    { $match: auth.role !== 'admin' ? { assignedTo: auth.role } : {} },
    {
      $group: {
        _id: '$stage',
        count: { $sum: 1 },
        totalValue: { $sum: '$value' },
      },
    },
  ]);

  return NextResponse.json({ opportunities, pipeline });
}

export async function POST(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const body = await req.json();

  const opp = await Opportunity.create({
    ...body,
    assignedTo: auth.role !== 'admin' ? auth.role : body.assignedTo,
  });

  return NextResponse.json({ opportunity: opp }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { opportunityId, ...updates } = await req.json();
  if (!opportunityId) return NextResponse.json({ error: 'opportunityId required' }, { status: 400 });

  if (updates.stage === 'won' || updates.stage === 'lost') {
    updates.closedAt = new Date();
  }

  const opp = await Opportunity.findByIdAndUpdate(opportunityId, updates, { new: true });
  return NextResponse.json({ opportunity: opp });
}
