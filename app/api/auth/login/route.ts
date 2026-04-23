import { NextResponse } from 'next/server';
import { getInternalUsers, encrypt } from '@/app/utils/auth';

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    const users = getInternalUsers();
    const user = users.find(
      (u: any) => u.username === username && u.password === password
    );

    if (user) {
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      const session = await encrypt({ user: { username: user.username, name: user.name, role: user.role }, expires });
      
      const response = NextResponse.json({ success: true }, { status: 200 });
      response.cookies.set('session', session, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        expires: expires,
        path: '/',
      });
      return response;
    } else {
      return NextResponse.json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng' }, { status: 401 });
    }
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Đã có lỗi xảy ra' }, { status: 500 });
  }
}
