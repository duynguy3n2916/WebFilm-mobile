import api from './api';

export const movieService = {
  // Lấy tất cả phim
  getAllMovies: async () => {
    try {
      const response = await api.get('/movies');
      console.log('getAllMovies response:', response);
      return response.movies || [];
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
      // 404 hoặc không có dữ liệu - bình thường
      if (error.response?.status === 404) {
        return [];
      }
      // Fallback: lấy từ getAllMovies và filter
      try {
        const allMovies = await api.get('/movies');
        const movies = Array.isArray(allMovies?.movies) ? allMovies.movies : [];
        return movies.filter(m => m.is_hot).slice(0, 5);
      } catch (fallbackError) {
        return [];
      }
    }
  },

  // Lấy phim đang chiếu
  getNowShowing: async () => {
    try {
      const response = await api.get('/movies/now-showing');
      return Array.isArray(response?.movies) ? response.movies : [];
    } catch (error) {
      // 404 hoặc không có dữ liệu - bình thường
      if (error.response?.status === 404) {
        return [];
      }
      // Fallback: lấy từ getAllMovies và filter
      try {
        const allMovies = await api.get('/movies');
        const movies = Array.isArray(allMovies?.movies) ? allMovies.movies : [];
        return movies.filter(m => m.status === 'now');
      } catch (fallbackError) {
        return [];
      }
    }
  },

  // Lấy phim sắp chiếu
  getComingSoon: async () => {
    try {
      const response = await api.get('/movies/coming-soon');
      return Array.isArray(response?.movies) ? response.movies : [];
    } catch (error) {
      // 404 hoặc không có dữ liệu - bình thường
      if (error.response?.status === 404) {
        return [];
      }
      // Fallback: lấy từ getAllMovies và filter
      try {
        const allMovies = await api.get('/movies');
        const movies = Array.isArray(allMovies?.movies) ? allMovies.movies : [];
        return movies.filter(m => m.status === 'soon');
      } catch (fallbackError) {
        return [];
      }
    }
  }
};


