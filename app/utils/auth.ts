import { SignJWT, jwtVerify } from 'jose';

const secretKey = process.env.JWT_SECRET || 'pink-pig-secret-key-12345';
const key = new TextEncoder().encode(secretKey);

const globalStore = global as any;
if (!globalStore.sysUsers) {
  globalStore.sysUsers = [
    { username: process.env.ADMIN_USERNAME || 'admin', password: process.env.ADMIN_PASSWORD || 'pinkpigadmin2026', name: 'Quản trị viên', role: 'admin' },
    { username: process.env.LAWYER_USERNAME || 'luatsu', password: process.env.LAWYER_PASSWORD || 'luatsu1234', name: 'Nhân viên', role: 'lawyer' }
  ];
}

export function getInternalUsers() {
  return globalStore.sysUsers;
}

export function addInternalUser(user: any) {
  globalStore.sysUsers.push(user);
}

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(key);
}

export async function decrypt(input: string): Promise<any> {
    try {
        const { payload } = await jwtVerify(input, key, {
            algorithms: ['HS256'],
        });
        return payload;
    } catch (error) {
        return null;
    }
}
