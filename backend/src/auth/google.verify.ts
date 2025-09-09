import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID!);

export async function verifyGoogleIdToken(idToken: string) {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID
  });
  
  const p = ticket.getPayload();
  if (!p?.email) throw new Error('email missing');
  if (p.iss !== 'accounts.google.com' && p.iss !== 'https://accounts.google.com') {
    throw new Error('invalid issuer');
  }
  if (p.email_verified === false) throw new Error('email not verified');
  
  return p; // email, name, picture, sub, email_verified, ...
}
