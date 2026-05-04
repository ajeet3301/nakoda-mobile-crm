import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthFromRequest } from '@/lib/auth';
import { Customer } from '@/models/Customer';

// Update catalog URL from admin
export async function POST(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!auth || auth.role !== 'admin') {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  const { catalogUrl } = await req.json();
  if (!catalogUrl) return NextResponse.json({ error: 'catalogUrl required' }, { status: 400 });

  // In production you'd store this in DB settings
  // For now return success - update CATALOG_PDF_URL env var in Vercel
  return NextResponse.json({
    success: true,
    message: 'Update CATALOG_PDF_URL in your Vercel environment variables to: ' + catalogUrl,
  });
}

// Get catalog stats
export async function GET(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();

  const sentCount = await Customer.countDocuments({ catalogSent: true });
  const totalCount = await Customer.countDocuments();

  return NextResponse.json({
    catalogUrl: process.env.CATALOG_PDF_URL || null,
    sentCount,
    totalCount,
    sendRate: totalCount > 0 ? Math.round((sentCount / totalCount) * 100) : 0,
  });
}
