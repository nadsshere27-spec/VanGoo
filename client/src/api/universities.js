// Admin calls for universities
import { api } from '../api.js';

export const listUniversities = () => api('admin/universities');
export const addUniversity = (data) => api('admin/universities', data);
