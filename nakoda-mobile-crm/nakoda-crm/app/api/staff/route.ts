import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthFromRequest, requireRole, hashPassword } from '@/lib/auth';
import { Staff } from '@/models/Staff';

export async function GET(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!requireRole(auth, ['admin'])) {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }
  await connectDB();
  const staff = await Staff.find({}, { passwordHash: 0 }).sort({ role: 1 });
  return NextResponse.json({ staff });
}

export async function PATCH(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!requireRole(auth, ['admin'])) {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }
  await connectDB();

  const body = await req.json();
  const { staffId, name, password, isActive } = body;

  const updates: Record<string, unknown> = {};
  if (name) updates.name = name;
  if (isActive !== undefined) updates.isActive = isActive;
  if (password) updates.passwordHash = await hashPassword(password);

  const staff = await Staff.findOneAndUpdate({ staffId }, updates, { new: true, projection: { passwordHash: 0 } });
  return NextResponse.json({ staff });
}
