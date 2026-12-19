import api from './api';
export const bookingService={
  createBooking:data=>api.post('/bookings',data),
  getMyBookings:()=>api.get('/bookings/my-bookings'),
  updateBookingStatus:(id,status)=>api.patch('/bookings/'+id+'/status',{status})
};
export default bookingService;
