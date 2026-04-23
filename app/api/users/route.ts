import { NextResponse } from 'next/server';
import { getInternalUsers, addInternalUser } from '@/app/utils/auth';

export async function GET(request: Request) {
  try {
    const users = getInternalUsers();
    // Do not return passwords for security, even though this is internal
    const safeUsers = users.map((u: any) => ({
      username: u.username,
      name: u.name,
      role: u.role,
    }));
    return NextResponse.json({ success: true, data: safeUsers });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Đã xảy ra lỗi' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { username, password, name, role } = await request.json();
    
    if (!username || !password || !name || !role) {
      return NextResponse.json({ success: false, error: 'Thiếu thông tin' }, { status: 400 });
    }

    const users = getInternalUsers();
    if (users.find((u: any) => u.username === username)) {
      return NextResponse.json({ success: false, error: 'Tên đăng nhập đã tồn tại' }, { status: 400 });
    }

    addInternalUser({ username, password, name, role });

    return NextResponse.json({ success: true, message: 'Đã tạo tài khoản thành công.' });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Đã xảy ra lỗi' }, { status: 500 });
  }
}
