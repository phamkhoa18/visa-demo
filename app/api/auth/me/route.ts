import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { decrypt } from '@/app/utils/auth';

export async function GET() {
  const cookieStore = await cookies();
  const session = cookieStore.get('session')?.value;
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const payload = await decrypt(session);
  if (!payload) {
    return NextResponse.json({ success: false, error: 'Invalid session' }, { status: 401 });
  }

  return NextResponse.json({ success: true, user: payload.user });
}
