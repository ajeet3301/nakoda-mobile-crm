import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthFromRequest, requireRole } from '@/lib/auth';
import { Product } from '@/models/Product';

export async function GET(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();

  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');
  const search = searchParams.get('search');
  const activeOnly = searchParams.get('activeOnly') !== 'false';
  const featured = searchParams.get('featured');

  const query: Record<string, unknown> = {};
  if (activeOnly) query.isActive = true;
  if (category) query.category = category;
  if (featured) query.isFeatured = true;
  if (search) {
    query.$text = { $search: search };
  }

  const products = await Product.find(query).sort({ isFeatured: -1, createdAt: -1 });

  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!requireRole(auth, ['admin'])) {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  await connectDB();

  const body = await req.json();
  const { name, sku, category, subcategory, description, images, retailPrice, wholesalePrice, oemPrice, currency, moq, stock, isActive, isFeatured, tags, specs } = body;

  if (!name || !sku || !category || retailPrice === undefined || wholesalePrice === undefined) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Check duplicate SKU
  const existing = await Product.findOne({ sku });
  if (existing) return NextResponse.json({ error: 'SKU already exists' }, { status: 409 });

  const product = await Product.create({
    name, sku, category, subcategory, description, images: images || [],
    retailPrice, wholesalePrice, oemPrice: oemPrice || null,
    currency: currency || 'INR', moq: moq || 1, stock: stock || 0,
    isActive: isActive !== false, isFeatured: isFeatured || false,
    tags: tags || [], specs: specs || {},
    createdBy: auth!.name, updatedBy: auth!.name,
  });

  return NextResponse.json({ product }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!requireRole(auth, ['admin'])) {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  await connectDB();

  const body = await req.json();
  const { productId, ...updates } = body;

  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 });

  updates.updatedBy = auth!.name;

  const product = await Product.findByIdAndUpdate(productId, updates, { new: true });
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

  return NextResponse.json({ product });
}

export async function DELETE(req: NextRequest) {
  const auth = getAuthFromRequest(req);
  if (!requireRole(auth, ['admin'])) {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  await connectDB();

  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('productId');

  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 });

  // Soft delete
  await Product.findByIdAndUpdate(productId, { isActive: false });
  return NextResponse.json({ success: true });
}
