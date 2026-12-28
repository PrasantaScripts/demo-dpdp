import { apiClient } from './client.js';

export function login({ email, password }) {
  return apiClient.post('/auth/login', { email, password }).then((r) => r.data.data);
}

export function fetchMe() {
  return apiClient.get('/auth/me').then((r) => r.data.data);
}

// "My profile": change your own name. Returns { user }.
export function updateMyProfile({ name }) {
  return apiClient.patch('/auth/me', { name }).then((r) => r.data.data);
}

// "My profile": set a new password (the current one is not asked for).
// Every other device is signed out; returns { access_token, refresh_token }
// that keep this one signed in.
export function changeMyPassword({ newPassword }) {
  return apiClient.post('/auth/change-password', { new_password: newPassword }).then((r) => r.data.data);
}

export function logout({ refreshToken }) {
  return apiClient.post('/auth/logout', { refresh_token: refreshToken }).then(() => true);
}
