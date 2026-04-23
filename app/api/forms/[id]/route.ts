import { NextResponse } from 'next/server';

// Temporary in-memory storage simulating a database.
// When you build your custom server, you will replace 'globalStore.mockDatabase'
// with your actual Database queries (MySQL, MongoDB, PostgreSQL, etc.)
const globalStore = global as any;
if (!globalStore.mockDatabase) {
  globalStore.mockDatabase = {};
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Save to server database
    globalStore.mockDatabase[id] = body;
    console.log(`[API] Saved data for case: ${id}`);
    
    return NextResponse.json({ success: true, message: 'Data synced to server' });
  } catch (error: any) {
    console.error('[API] Error saving form data:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    
    // Read from server database
    const data = globalStore.mockDatabase[id];
    
    if (data) {
      return NextResponse.json({ success: true, data });
    } else {
      return NextResponse.json({ success: false, error: 'No server data found for this case.' }, { status: 404 });
    }
  } catch (error: any) {
    console.error('[API] Error fetching form data:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
