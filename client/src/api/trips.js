// Admin calls for trips and pickup order
import { api } from '../api.js';

export const listTrips = () => api('admin/trips');
export const addTrip = (data) => api('admin/trips', data);
export const setTripActive = (id, isActive) => api(`admin/trips/${id}`, { isActive }, 'PATCH');
export const addRider = (id, studentId) => api(`admin/trips/${id}/riders`, { studentId });
export const autoRider = (data) => api('admin/trips/auto', data);
export const removeRider = (id, studentId) => api(`admin/trips/${id}/riders/${studentId}`, null, 'DELETE');
export const saveOrder = (id, studentIds) => api(`admin/trips/${id}/order`, { studentIds }, 'PUT');
export const editTrip = (id, data) => api(`admin/trips/${id}`, data, 'PUT');
export const saveSchedule = (studentId, days) => api(`admin/students/${studentId}/schedule`, { days }, 'PUT');
export const deleteTrip = (id) => api(`admin/trips/${id}`, null, 'DELETE');
