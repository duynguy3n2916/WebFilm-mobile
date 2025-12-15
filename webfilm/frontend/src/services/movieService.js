import api from './api';

export const movieService = {
  // Lấy tất cả phim
  getAllMovies: async () => {
    try {
      const response = await api.get('/movies');
      return Array.isArray(response?.movies) ? response.movies : [];
    } catch (error) {
      console.error('Error getAllMovies:', error);
      return [];
    }
  },

  // Lấy phim theo ID
  getMovieById: async (id) => {
    try {
      const response = await api.get(`/movies/${id}`);
      return response.movie;
    } catch (error) {
      console.error('Error getMovieById:', error);
      throw error;
    }
  },

  // Lấy phim hot
  getHotMovies: async () => {
    try {
      const response = await api.get('/movies/hot');
      return Array.isArray(response?.movies) ? response.movies : [];
    } catch (error) {
      // 404 là bình thường nếu không có phim hot
      if (error.response?.status === 404) {
        return [];
      }
      console.error('Error getHotMovies:', error);
      return [];
    }
  },

  // Lấy phim đang chiếu
  getNowShowing: async () => {
    try {
      const response = await api.get('/movies/now-showing');
      return Array.isArray(response?.movies) ? response.movies : [];
    } catch (error) {
      // 404 là bình thường nếu không có phim đang chiếu
      if (error.response?.status === 404) {
        return [];
      }
      console.error('Error getNowShowing:', error);
      return [];
    }
  },

  // Lấy phim sắp chiếu
  getComingSoon: async () => {
    try {
      const response = await api.get('/movies/coming-soon');
      return Array.isArray(response?.movies) ? response.movies : [];
    } catch (error) {
      // 404 là bình thường nếu không có phim sắp chiếu
      if (error.response?.status === 404) {
        return [];
      }
      console.error('Error getComingSoon:', error);
      return [];
    }
  }
};
