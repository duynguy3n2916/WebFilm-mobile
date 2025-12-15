import api from './api';

export const seatService = {
  // Lấy ghế theo showtime
  getSeatsByShowtime: async (showtimeId) => {
    const response = await api.get(`/seats/${showtimeId}`);
    return response;
  }
};




