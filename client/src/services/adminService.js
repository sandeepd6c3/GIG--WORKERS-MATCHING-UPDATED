import api from './api';
export const adminService={
  getDashboardStats:()=>api.get('/admin/stats'),
  getUsers:()=>api.get('/admin/users'),
  getPendingVerifications:()=>api.get('/admin/verifications'),
  updateVerificationStatus:(id,status)=>api.patch('/admin/verifications/'+id,{action:status==='approved'?'approve':'reject'}),
  getWorkers:()=>api.get('/admin/workers'),
  getBookings:()=>api.get('/admin/bookings')
};
export default adminService;
