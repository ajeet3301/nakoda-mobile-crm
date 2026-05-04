import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthFromRequest, requireRole } from '@/lib/auth';
import { Settings, DEFAULT_SETTINGS } from '@/models/Settings';

async function seedSettings() {
  const count = await Settings.countDocuments();
  if (count > 0) return;
  await Settings.insertMany(
    DEFAULT_SETTINGS.map((s) => ({ ...s, updatedBy: 'system' }))
  );
}

export async function GET(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!requireRole(auth, ['admin'])) {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }
  await connectDB();
  await seedSettings();
  const settings = await Settings.find().sort({ category: 1, key: 1 });
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!requireRole(auth, ['admin'])) {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }
  await connectDB();

  const { key, value } = await req.json();
  if (!key) return NextResponse.json({ error: 'key required' }, { status: 400 });

  const setting = await Settings.findOneAndUpdate(
    { key },
    { value, updatedBy: auth!.name },
    { new: true, upsert: true }
  );
  return NextResponse.json({ setting });
}

export async function POST(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!requireRole(auth, ['admin'])) {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }
  await connectDB();

  // Bulk update
  const { updates } = await req.json() as { updates: { key: string; value: string }[] };
  if (!Array.isArray(updates)) {
    return NextResponse.json({ error: 'updates array required' }, { status: 400 });
  }

  const ops = updates.map(({ key, value }) => ({
    updateOne: {
      filter: { key },
      update: { $set: { value, updatedBy: auth!.name } },
      upsert: true,
    },
  }));

  await Settings.bulkWrite(ops);
  return NextResponse.json({ success: true, updated: updates.length });
}
