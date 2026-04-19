import axios from 'axios';

const api = axios.create({
  baseURL: (import.meta as any).env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export function setAuthToken(token: string | null) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

// Authentication
export const auth = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (email: string, password: string) =>
    api.post('/auth/register', { email, password }),
};

// Metadata
export const metadata = {
  getEntities: () => api.get('/metadata/entities'),
  getEntityMetadata: (entityName: string) =>
    api.get(`/metadata/entities/${encodeURIComponent(entityName)}`),
  createEntity: (data: Record<string, any>) =>
    api.post('/metadata/entities', data),
  addField: (entityId: string, fieldData: Record<string, any>) =>
    api.post(`/metadata/entities/${entityId}/fields`, fieldData),
  createRelationship: (relationshipData: Record<string, any>) =>
    api.post('/metadata/relationships', relationshipData),
};

// Dynamic Entities CRUD
export const entities = {
  list: (entityType: string, filters?: Record<string, any>) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      });
    }
    const queryString = params.toString();
    const baseUrl = `/entities/${entityType}`;
    const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
    return api.get(url);
  },

  get: (entityType: string, id: string) =>
    api.get(`/entities/${entityType}/${id}`),

  create: (entityType: string, data: Record<string, any>) =>
    api.post(`/entities/${entityType}`, data),

  update: (entityType: string, id: string, data: Record<string, any>) =>
    api.put(`/entities/${entityType}/${id}`, data),

  delete: (entityType: string, id: string) =>
    api.delete(`/entities/${entityType}/${id}`),

  search: async (entityType: string, searchTerm: string) => {
    // Search across all fields
    const result = await api.get(`/entities/${entityType}`, {
      params: { search: searchTerm },
    });
    return result;
  },

  filter: (entityType: string, filters: Record<string, any>) =>
    entities.list(entityType, filters),
};

export const workflows = {
  list: () => api.get('/workflows'),
  get: (id: string) => api.get(`/workflows/${id}`),
  create: (data: Record<string, any>) => api.post('/workflows', data),
  update: (id: string, data: Record<string, any>) => api.put(`/workflows/${id}`, data),
  delete: (id: string) => api.delete(`/workflows/${id}`),
  trigger: (id: string, data?: Record<string, any>) => api.post(`/workflows/${id}/trigger`, data),
  executions: (id: string) => api.get(`/workflows/${id}/executions`),
};

export const audit = {
  history: (entityType: string, entityId?: string) => {
    const baseUrl = `/audit/history/${entityType}`;
    const url = entityId ? `${baseUrl}/${entityId}` : baseUrl;
    return api.get(url);
  },
  logs: (entityType?: string, userId?: string, limit: number = 100) =>
    api.get('/audit/logs', {
      params: { entityType, userId, limit },
    }),
  userActivity: (userId: string, startDate?: string, endDate?: string) =>
    api.get(`/audit/user/${userId}`, {
      params: { startDate, endDate },
    }),
  fieldChanges: (entityType: string, field: string, limit?: number) =>
    api.get(`/audit/changes/${entityType}/${field}`, {
      params: { limit },
    }),
  stats: () => api.get('/audit/stats'),
  export: (entityType?: string) =>
    api.get('/audit/export', {
      params: entityType ? { entityType } : undefined,
    }),
};

export default api;
