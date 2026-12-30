// Admin calls for students and their fees
import { api } from '../api.js';

export const listStudents = () => api('admin/students');
export const addStudent = (data) => api('admin/students', data);
export const listFees = () => api('admin/fees');
