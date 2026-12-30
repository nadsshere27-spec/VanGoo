// Admin calls for fee records
import { api } from '../api.js';

export const listFees = () => api('admin/fees');
export const addFee = (data) => api('admin/fees', data);
export const editFee = (id, data) => api(`admin/fees/${id}`, data, 'PATCH');
