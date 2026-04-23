// src/utils/auth.js

// Mock JWT Generation
export function generateMockToken(username) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(JSON.stringify({ 
    user: username,
    role: "admin",
    exp: Date.now() + 1000 * 60 * 60 * 24 // 24 hours
  }));
  const signature = btoa("mock-signature-do-not-use-in-prod");
  return `${header}.${payload}.${signature}`;
}

export function decodeMockToken(token) {
  try {
    const [, payloadBase64] = token.split('.');
    const payload = JSON.parse(atob(payloadBase64));
    return payload;
  } catch (e) {
    return null;
  }
}

export function isAuthenticated() {
  const token = localStorage.getItem("ai_collab_token");
  if (!token) return false;
  
  const payload = decodeMockToken(token);
  if (!payload || payload.exp < Date.now()) {
    localStorage.removeItem("ai_collab_token");
    return false;
  }
  return true;
}

export async function login(username) {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username })
    });
    const data = await res.json();
    if (data.token) {
      localStorage.setItem("ai_collab_token", data.token);
      return data.token;
    }
    return null;
  } catch (err) {
    console.error('Login error:', err);
    return null;
  }
}

export function logout() {
  localStorage.removeItem("ai_collab_token");
}

export function getCurrentUser() {
  const token = localStorage.getItem("ai_collab_token");
  if (!token) return null;
  const payload = decodeMockToken(token);
  return payload ? payload.user : null;
}
