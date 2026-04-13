import { auth } from '@/auth';
import clientPromise from '@/lib/mongodb';
import { NextRequest, NextResponse } from 'next/server';

// Helper: get a valid access token for the user's Google account
async function getGoogleAccessToken(userId: string) {
  const client = await clientPromise;
  const db = client.db();

  const account = await db.collection('accounts').findOne({
    userId,
    provider: 'google',
  });

  if (!account) return { error: 'no_account' };

  // Check if Drive scope is granted
  if (!account.scope || !account.scope.includes('drive')) {
    return { error: 'drive_scope_missing' };
  }

  let accessToken = account.access_token;

  // Refresh if expired
  const nowSecs = Math.floor(Date.now() / 1000);
  if (account.expires_at && nowSecs > account.expires_at - 60) {
    if (!account.refresh_token) return { error: 'token_expired' };

    const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        refresh_token: account.refresh_token,
        grant_type: 'refresh_token',
      }),
    });

    const tokens = await refreshRes.json();
    if (!tokens.access_token) return { error: 'refresh_failed' };

    accessToken = tokens.access_token;

    // Update stored token
    await db.collection('accounts').updateOne(
      { _id: account._id },
      {
        $set: {
          access_token: tokens.access_token,
          expires_at: nowSecs + (tokens.expires_in || 3600),
        },
      }
    );
  }

  return { accessToken };
}

// GET /api/connectors/gdrive?q=search — list Drive files
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { accessToken, error } = await getGoogleAccessToken(session.user.id!);
  if (error) return NextResponse.json({ error }, { status: error === 'Unauthorized' ? 401 : 403 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || '';
  const fileId = searchParams.get('fileId'); // if fetching content

  // Fetch file content
  if (fileId) {
    const mimeType = searchParams.get('mimeType') || '';
    let url: string;

    // Google Docs → export as plain text
    if (mimeType.includes('google-apps.document')) {
      url = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=text/plain`;
    } else if (mimeType.includes('google-apps.spreadsheet')) {
      url = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=text/csv`;
    } else {
      url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
    }

    const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!res.ok) return NextResponse.json({ error: 'Failed to fetch file' }, { status: 500 });
    const text = await res.text();
    return NextResponse.json({ content: text.slice(0, 8000) }); // limit to 8000 chars
  }

  // List files
  const query = q
    ? `name contains '${q.replace(/'/g, "\\'")}' and trashed=false`
    : "trashed=false and (mimeType='application/vnd.google-apps.document' or mimeType='application/vnd.google-apps.spreadsheet' or mimeType='text/plain' or mimeType='application/pdf')";

  const driveRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?${new URLSearchParams({
      q: query,
      fields: 'files(id,name,mimeType,modifiedTime,size)',
      orderBy: 'modifiedTime desc',
      pageSize: '50',
    })}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  const data = await driveRes.json();
  return NextResponse.json(data);
}
