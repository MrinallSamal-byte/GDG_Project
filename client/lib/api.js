import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
    baseURL: API_BASE,
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
});

// Attach JWT token to every request if available
api.interceptors.request.use((config) => {
    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('accessToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

// Handle 401 responses globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            if (typeof window !== 'undefined') {
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                // Redirect to login only if not already there
                if (!window.location.pathname.includes('/login')) {
                    window.location.href = '/login';
                }
            }
        }
        return Promise.reject(error);
    }
);

// ─── Auth ───
export const authApi = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    logout: () => api.post('/auth/logout'),
    forgotPassword: (data) => api.post('/auth/forgot-password', data),
    resetPassword: (data) => api.post('/auth/reset-password', data),
    verifyEmail: (token) => api.get(`/auth/verify-email/${token}`),
    getMe: () => api.get('/auth/me'),
};

// ─── Users ───
export const userApi = {
    getProfile: (id) => api.get(`/users/${id}`),
    updateProfile: (id, data) => api.put(`/users/${id}`, data),
    updateTechStacks: (id, data) => api.put(`/users/${id}/tech-stacks`, data),
    uploadAvatar: (id, formData) =>
        api.post(`/users/${id}/avatar`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
};

// ─── Events ───
export const eventApi = {
    list: (params) => api.get('/events', { params }),
    featured: () => api.get('/events/featured'),
    getById: (id) => api.get(`/events/${id}`),
    create: (data) => api.post('/events', data),
    update: (id, data) => api.put(`/events/${id}`, data),
    delete: (id) => api.delete(`/events/${id}`),
    getStats: (id) => api.get(`/events/${id}/stats`),
    // Sub-resources
    getRounds: (id) => api.get(`/events/${id}/rounds`),
    addRound: (id, data) => api.post(`/events/${id}/rounds`, data),
    getFaqs: (id) => api.get(`/events/${id}/faqs`),
    addFaq: (id, data) => api.post(`/events/${id}/faqs`, data),
    getJudges: (id) => api.get(`/events/${id}/judges`),
    addJudge: (id, data) => api.post(`/events/${id}/judges`, data),
    getSponsors: (id) => api.get(`/events/${id}/sponsors`),
    addSponsor: (id, data) => api.post(`/events/${id}/sponsors`, data),
    getPrizes: (id) => api.get(`/events/${id}/prizes`),
    addPrize: (id, data) => api.post(`/events/${id}/prizes`, data),
    getAnnouncements: (id) => api.get(`/events/${id}/announcements`),
    postAnnouncement: (id, data) => api.post(`/events/${id}/announcements`, data),
};

// ─── Form Fields ───
export const formFieldApi = {
    getFields: (eventId) => api.get(`/events/${eventId}/form-fields`),
    createField: (eventId, data) => api.post(`/events/${eventId}/form-fields`, data),
    updateField: (eventId, fieldId, data) => api.put(`/events/${eventId}/form-fields/${fieldId}`, data),
    deleteField: (eventId, fieldId) => api.delete(`/events/${eventId}/form-fields/${fieldId}`),
};

// ─── Registrations ───
export const registrationApi = {
    getEventRegistrations: (eventId, params) => api.get(`/events/${eventId}/registrations`, { params }),
    register: (eventId, data) => api.post(`/events/${eventId}/register`, data),
    getById: (id) => api.get(`/registrations/${id}`),
    cancel: (id) => api.delete(`/registrations/${id}`),
};

// ─── Teams ───
export const teamApi = {
    getEventTeams: (eventId) => api.get(`/events/${eventId}/teams`),
    createTeam: (eventId, data) => api.post(`/events/${eventId}/teams`, data),
    getById: (id) => api.get(`/teams/${id}`),
    update: (id, data) => api.put(`/teams/${id}`, data),
    delete: (id) => api.delete(`/teams/${id}`),
    getMembers: (id) => api.get(`/teams/${id}/members`),
    removeMember: (teamId, userId) => api.delete(`/teams/${teamId}/members/${userId}`),
    sendJoinRequest: (teamId, data) => api.post(`/teams/${teamId}/join-requests`, data),
    getJoinRequests: (teamId) => api.get(`/teams/${teamId}/join-requests`),
    approveRequest: (requestId) => api.put(`/join-requests/${requestId}/approve`),
    declineRequest: (requestId) => api.put(`/join-requests/${requestId}/decline`),
    getMessages: (teamId, params) => api.get(`/teams/${teamId}/messages`, { params }),
    sendMessage: (teamId, data) => api.post(`/teams/${teamId}/messages`, data),
};

// ─── Notifications ───
export const notificationApi = {
    getAll: (params) => api.get('/notifications', { params }),
    markAsRead: (id) => api.put(`/notifications/${id}/read`),
    markAllAsRead: () => api.put('/notifications/read-all'),
};

// ─── Dashboard ───
export const dashboardApi = {
    getMyEvents: () => api.get('/dashboard/my-events'),
    getMyTeams: () => api.get('/dashboard/my-teams'),
    getPendingRequests: () => api.get('/dashboard/pending-requests'),
};

export default api;
