import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Linking,
} from 'react-native';
import { movieService } from '../services/movieService';
import { showtimeService } from '../services/showtimeService';

const { width } = Dimensions.get('window');

const MovieDetailScreen = ({ route, navigation }) => {
  const { movieId } = route.params;
  const [movie, setMovie] = useState(null);
  const [days, setDays] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMovieDetail();
    loadDays();
  }, []);

  useEffect(() => {
    if (selectedDate && movie) {
      loadShowtimes();
    }
  }, [selectedDate, movie]);

  const loadMovieDetail = async () => {
    try {
      const data = await movieService.getMovieById(movieId);
      setMovie(data);
    } catch (error) {
      console.error('Error loading movie:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDays = async () => {
    try {
      const data = await showtimeService.getDays();
      setDays(data);
      if (data.length > 0) {
        setSelectedDate(data[0].key);
      }
    } catch (error) {
      console.error('Error loading days:', error);
    }
  };

  const loadShowtimes = async () => {
    try {
      const data = await showtimeService.getShowtimesByMovieAndDate(movieId, selectedDate);
      setShowtimes(data);
    } catch (error) {
      console.error('Error loading showtimes:', error);
      setShowtimes([]);
    }
  };

  const handleBooking = (showtime) => {
    navigation.navigate('Booking', { movie, showtime });
  };

  const formatMoney = (value) => {
    const n = Number(value || 0);
    // Format với dấu chấm phân cách hàng nghìn, không có số thập phân
    return n.toLocaleString('vi-VN', { 
      maximumFractionDigits: 0,
      minimumFractionDigits: 0
    }).replace(/,/g, '.') + 'đ';
  };

  const getYouTubeUrl = (url) => {
    if (!url) return '';
    
    // Nếu đã là YouTube URL thì trả về luôn
    if (url.includes('youtube.com/watch') || url.includes('youtu.be/')) {
      return url;
    }
    
    // Xử lý YouTube embed URL
    let videoId = '';
    if (url.includes('youtube.com/embed/')) {
      videoId = url.split('embed/')[1]?.split('?')[0];
    } else if (url.includes('youtu.be/embed/')) {
      videoId = url.split('embed/')[1]?.split('?')[0];
    }
    
    if (videoId) {
      return `https://www.youtube.com/watch?v=${videoId}`;
    }
    
    return url;
  };

  const handleTrailerPress = async () => {
    const trailerUrl = movie.trailer_url || movie.trailer;
    if (trailerUrl) {
      const youtubeUrl = getYouTubeUrl(trailerUrl);
      const supported = await Linking.canOpenURL(youtubeUrl);
      if (supported) {
        await Linking.openURL(youtubeUrl);
      } else {
        console.error('Cannot open URL: ', youtubeUrl);
      }
    }
  };

  if (loading || !movie) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#111" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  const tags = Array.isArray(movie.tags) ? movie.tags : JSON.parse(movie.tags || '[]');

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Main Content */}
      <View style={styles.detailMain}>
        {/* Poster Section */}
        <View style={styles.posterSection}>
          <Image
            source={{ uri: movie.poster_url || movie.poster || 'https://via.placeholder.com/400x600' }}
            style={styles.detailPoster}
            resizeMode="contain"
          />
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.detailList}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Tên phim:</Text>
              <Text style={styles.detailValueText}>{movie.title}</Text>
            </View>

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Phân loại:</Text>
              <View style={styles.detailValue}>
                <View style={styles.ratingBadge}>
                  <Text style={styles.ratingBadgeText}>P</Text>
                </View>
                <Text style={styles.detailValueText}>Phim phổ biến với mọi độ tuổi</Text>
              </View>
            </View>

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Định dạng:</Text>
              <Text style={styles.detailValueText}>2D</Text>
            </View>

            {movie.director && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Đạo diễn:</Text>
                <Text style={styles.detailValueText}>{movie.director}</Text>
              </View>
            )}

            {movie.cast && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Diễn viên:</Text>
                <Text style={styles.detailValueText}>{movie.cast}</Text>
              </View>
            )}

            {tags.length > 0 && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Thể loại:</Text>
                <Text style={styles.detailValueText}>{tags.join(', ')}</Text>
              </View>
            )}

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Khởi chiếu:</Text>
              <Text style={styles.detailValueText}>
                {movie.release_date || movie.releaseDate || 'Sắp ra mắt'}
              </Text>
            </View>

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Thời lượng:</Text>
              <Text style={styles.detailValueText}>{movie.duration} phút</Text>
            </View>

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Ngôn ngữ:</Text>
              <Text style={styles.detailValueText}>Phụ đề</Text>
            </View>

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Mô tả:</Text>
              <Text style={styles.detailValueText} numberOfLines={0}>
                {movie.description || movie.desc || 'Chưa có mô tả'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Showtimes Section */}
      {days.length > 0 && (
        <View style={styles.showtimesSection}>
          <Text style={styles.showtimesTitle}>Chọn suất chiếu</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysContainer}>
            {days.map((day) => (
              <TouchableOpacity
                key={day.key}
                style={[styles.dayButton, selectedDate === day.key && styles.dayButtonActive]}
                onPress={() => setSelectedDate(day.key)}
              >
                <Text style={[styles.dayText, selectedDate === day.key && styles.dayTextActive]}>
                  {day.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {showtimes.length > 0 ? (
            <View style={styles.showtimesGrid}>
              {showtimes.map((showtime) => {
                const total = Number(showtime.room_total_seats) || 0;
                const availableCalc = Number(showtime.available_seats_calculated);
                const available = Number.isFinite(availableCalc) ? availableCalc : total;
                
                return (
                  <TouchableOpacity
                    key={showtime.id}
                    style={[
                      styles.showtimeCard,
                      available === 0 && styles.showtimeCardSoldOut
                    ]}
                    onPress={() => handleBooking(showtime)}
                    disabled={available === 0}
                  >
                    <Text style={styles.showtimeTime}>{showtime.show_time}</Text>
                    <Text style={styles.showtimeRoom}>Phòng {showtime.room_number}</Text>
                    <Text style={styles.showtimeCinema}>{showtime.cinema_name}</Text>
                    <Text style={styles.showtimeSeats}>
                      {available}/{total} ghế trống
                    </Text>
                    <Text style={styles.showtimePrice}>
                      {formatMoney(showtime.price)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.noShowtimes}>
              <Text style={styles.noShowtimesText}>Không có suất chiếu cho ngày này</Text>
            </View>
          )}
        </View>
      )}

      {/* Trailer Section */}
      {movie.trailer_url || movie.trailer ? (
        <View style={styles.trailerSection}>
          <Text style={styles.trailerTitle}>Trailer</Text>
          <TouchableOpacity 
            style={styles.trailerContainer}
            onPress={handleTrailerPress}
            activeOpacity={0.8}
          >
            <View style={styles.trailerButton}>
              <Image
                source={{ uri: movie.poster_url }}
                style={styles.trailerThumbnail}
                resizeMode="cover"
              />
              <View style={styles.trailerOverlay}>
                <View style={styles.playButton}>
                  <Text style={styles.playButtonIcon}>▶</Text>
                </View>
                <Text style={styles.trailerButtonText}>Xem Trailer</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollContent: {
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#fff',
  },
  // Main Content
  detailMain: {
    padding: 16,
    paddingBottom: 24,
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  posterSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    width: '100%',
    paddingVertical: 0,
  },
  detailPoster: {
    width: width * 0.4,
    height: width * 0.6,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
    backgroundColor: '#1a1a1a',
  },
  infoSection: {
    width: '100%',
    marginTop: 0,
    paddingTop: 0,
    marginBottom: 24,
  },
  detailList: {
    gap: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    width: '100%',
    marginTop: 0,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 6,
  },
  detailLabel: {
    fontWeight: '700',
    color: '#fff',
    width: 100,
    fontSize: 14,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    flexShrink: 0,
    paddingRight: 12,
  },
  detailValue: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    minWidth: 0,
  },
  detailValueText: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  ratingBadge: {
    backgroundColor: '#f44336',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  ratingBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '900',
  },
  // Showtimes Section
  showtimesSection: {
    padding: 16,
    paddingTop: 32,
  },
  showtimesTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 20,
    textAlign: 'center',
  },
  daysContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  dayButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  dayButtonActive: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  dayText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    fontWeight: '600',
  },
  dayTextActive: {
    color: '#000',
  },
  showtimesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
  showtimeCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    minWidth: width * 0.4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  showtimeCardSoldOut: {
    opacity: 0.5,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  showtimeTime: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  showtimeRoom: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  showtimeCinema: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 4,
  },
  showtimeSeats: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
    fontWeight: '600',
  },
  showtimePrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fbbf24',
  },
  noShowtimes: {
    padding: 40,
    alignItems: 'center',
  },
  noShowtimesText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  // Trailer Section
  trailerSection: {
    padding: 16,
    paddingTop: 32,
    paddingBottom: 40,
  },
  trailerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 20,
    textAlign: 'center',
  },
  trailerContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    aspectRatio: 16 / 9,
  },
  trailerButton: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  trailerThumbnail: {
    width: '100%',
    height: '100%',
  },
  trailerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  playButtonIcon: {
    fontSize: 24,
    color: '#111',
    marginLeft: 4,
  },
  trailerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default MovieDetailScreen;
