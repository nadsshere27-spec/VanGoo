// Admin calls for vehicles
import { api } from '../api.js';

export const listVehicles = () => api('admin/vehicles');
export const addVehicle = (data) => api('admin/vehicles', data);
export const setVehicleActive = (id, isActive) => api(`admin/vehicles/${id}`, { isActive }, 'PATCH');
