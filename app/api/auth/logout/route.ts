import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete('nyuli_access_token');
  cookieStore.delete('nyuli_session');
  
  const response = NextResponse.json({ message: 'Successfully signed out.' });
  // Explicitly add Set-Cookie deletion headers to response
  response.cookies.delete('nyuli_access_token');
  response.cookies.delete('nyuli_session');
  
  return response;
}
