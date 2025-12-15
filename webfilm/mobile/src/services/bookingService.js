import api from './api';

export const bookingService = {
  // Lấy vé của user
  getUserBookings: async (userId) => {
    const response = await api.get(`/bookings/user/${userId}`);
    return response.bookings;
  },

  // Tạo booking mới
  createBooking: async (bookingData) => {
    const response = await api.post('/bookings', bookingData);
    return response;
  }
};




