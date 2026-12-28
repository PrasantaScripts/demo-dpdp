import { apiClient } from './client.js';

// The permission list and custom roles (access control redesign, 2026-11-12).
// Returns { permissions: [{ key, label, locked, roles }], roles: [{ id, name, permissions, users_count }] }.
export const listRoles = () => apiClient.get('/roles').then((r) => r.data.data);
export const createRole = (body) => apiClient.post('/roles', body).then((r) => r.data.data);
export const updateRole = (id, body) => apiClient.patch(`/roles/${id}`, body).then((r) => r.data.data);
export const deleteRole = (id) => apiClient.delete(`/roles/${id}`).then(() => true);
