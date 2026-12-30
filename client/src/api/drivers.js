// Admin calls for drivers
import { api } from '../api.js';

export const listDrivers = () => api('admin/drivers');
export const addDriver = (data) => api('admin/drivers', data);
