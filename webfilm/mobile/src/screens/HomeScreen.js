import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  ImageBackground,
  Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { movieService } from '../services/movieService';
import api from '../services/api';
import Hero3D from '../components/Hero3D';

const { width, height } = Dimensions.get('window');


const getBannerImage = (index) => {
  // Sử dụng require() cho local images trong React Native
  const bannerImages = [
    require('../../assets/banners/banner1.jpg'),
    require('../../assets/banners/banner2.jpg'),
    require('../../assets/banners/banner3.jpg'),
  ];
  
  return bannerImages[index] || bannerImages[0];
};

const HomeScreen = ({ navigation }) => {
  const [hotMovies, setHotMovies] = useState([]);
  const [nowShowing, setNowShowing] = useState([]);
  const [comingSoon, setComingSoon] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bannerIndex, setBannerIndex] = useState(0);
  const bannerRef = useRef(null);
  const [theaterAddress, setTheaterAddress] = useState('Rạp CinemaX – 96A Đ. Trần Phú, P. Mộ Lao, Hà Đông, Hà Nội, Việt Nam');
  const [mapHtml, setMapHtml] = useState('');
  
  // Banner slides giống frontend
  const bannerSlides = [0, 1, 2]; // Index của banner images

  useEffect(() => {
    loadMovies();
    loadTheaterInfo();
  }, []);

  // Auto slide banner
  useEffect(() => {
    const interval = setInterval(() => {
      setBannerIndex((prev) => {
        const nextIndex = (prev + 1) % bannerSlides.length;
        if (bannerRef.current) {
          bannerRef.current.scrollTo({ x: nextIndex * width, animated: true });
        }
        return nextIndex;
      });
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Scroll banner khi bannerIndex thay đổi
  useEffect(() => {
    if (bannerRef.current) {
      bannerRef.current.scrollTo({ x: bannerIndex * width, animated: true });
    }
  }, [bannerIndex]);

  const loadMovies = async () => {
    try {
      console.log('Loading movies...');
      setLoading(true);
      
      // Thử load tất cả phim trước để có fallback
      let allMovies = [];
      try {
        const response = await movieService.getAllMovies();
        allMovies = Array.isArray(response) ? response : [];
        console.log('All movies loaded:', allMovies.length);
      } catch (error) {
        console.error('Error loading all movies:', error);
      }
      
      // Load các loại phim, nếu có lỗi thì dùng fallback từ allMovies
      const [hot, now, soon] = await Promise.allSettled([
        movieService.getHotMovies(),
        movieService.getNowShowing(),
        movieService.getComingSoon(),
      ]);
      
      // Xử lý kết quả từ Promise.allSettled với fallback
      let hotMovies = hot.status === 'fulfilled' && Array.isArray(hot.value) && hot.value.length > 0 
        ? hot.value.slice(0, 5) 
        : allMovies.filter(m => m.is_hot || m.hot).slice(0, 5);
      
      let nowMovies = now.status === 'fulfilled' && Array.isArray(now.value) && now.value.length > 0 
        ? now.value 
        : allMovies.filter(m => m.status === 'now' || m.status === 'showing' || !m.status).slice(0, 10);
      
      let soonMovies = soon.status === 'fulfilled' && Array.isArray(soon.value) && soon.value.length > 0 
        ? soon.value 
        : allMovies.filter(m => m.status === 'soon' || m.status === 'coming').slice(0, 10);
      
      // Nếu vẫn không có phim nào, dùng allMovies cho tất cả
      if (hotMovies.length === 0 && allMovies.length > 0) {
        hotMovies = allMovies.slice(0, 5);
      }
      if (nowMovies.length === 0 && allMovies.length > 0) {
        nowMovies = allMovies.slice(0, 10);
      }
      if (soonMovies.length === 0 && allMovies.length > 0) {
        soonMovies = allMovies.slice(0, 10);
      }
      
      setHotMovies(hotMovies);
      setNowShowing(nowMovies);
      setComingSoon(soonMovies);
      
      console.log('Movies loaded:', { 
        hot: hotMovies.length, 
        now: nowMovies.length, 
        soon: soonMovies.length,
        all: allMovies.length
      });
      
      // Log lỗi nếu có (nhưng không throw)
      if (hot.status === 'rejected' && __DEV__) {
        console.warn('Warning getHotMovies:', hot.reason?.message || hot.reason);
      }
      if (now.status === 'rejected' && __DEV__) {
        console.warn('Warning getNowShowing:', now.reason?.message || now.reason);
      }
      if (soon.status === 'rejected' && __DEV__) {
        console.warn('Warning getComingSoon:', soon.reason?.message || soon.reason);
      }
    } catch (error) {
      // Fallback nếu có lỗi bất ngờ - thử load tất cả phim
      console.error('Error loading movies:', error);
      try {
        const allMovies = await movieService.getAllMovies();
        const movies = Array.isArray(allMovies) ? allMovies : [];
        setHotMovies(movies.slice(0, 10));
        setNowShowing(movies.slice(0, 10));
        setComingSoon(movies.slice(0, 10));
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError);
        setHotMovies([]);
        setNowShowing([]);
        setComingSoon([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadTheaterInfo = async () => {
    try {
      const response = await api.get('/cinemas');
      const cinemas = Array.isArray(response?.cinemas) ? response.cinemas : [];
      const first = cinemas[0];
      const name = first?.name || 'Rạp WebFilm';
      const address = first?.address || first?.location || theaterAddress;
      // Nếu DB chưa có toạ độ, fallback về địa chỉ Hà Đông
      const lat = Number(first?.latitude) || 20.980362;
      const lng = Number(first?.longitude) || 105.790322;

      setTheaterAddress(`${name} – ${address}`);
      setMapHtml(buildIframeHtml(lat, lng));
    } catch (error) {
      console.error('Error loadTheaterInfo:', error);
      // fallback giữ nguyên default
      setMapHtml(buildIframeHtml(20.980362, 105.790322));
    }
  };

  const buildIframeHtml = (lat, lng) => {
    const fallbackUrl = `https://www.google.com/maps?q=${lat},${lng}&z=16&output=embed`;

    return `
      <html>
        <head>
          <meta name="viewport" content="initial-scale=1.0, maximum-scale=1.0">
          <style>html, body { margin:0; padding:0; height:100%; background:#000; }</style>
        </head>
        <body style="background:#000">
          <iframe
            src="${fallbackUrl}"
            width="100%"
            height="100%"
            style="border:0;"
            allowfullscreen
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade">
          </iframe>
        </body>
      </html>
    `;
  };

  const renderBanner = () => {
    return (
      <View style={styles.heroContainer}>
        {/* Background gradient đen */}
        <View style={styles.heroBackground} />
        
        {/* Content container */}
        <View style={styles.heroContent}>
          {/* Text content bên trái */}
          <View style={styles.heroTextContainer}>
            <Text style={styles.heroSubtitle}>RẠP PHIM PREMIUM</Text>
            <Text style={styles.heroTitle}>
              TRẢI NGHIỆM{'\n'}ĐỈNH CAO
            </Text>
            <Text style={styles.heroDescription}>
              Phim mới nhất với chất lượng 4K{'\n'}
              Âm thanh vòm 7.1 sống động như thật
            </Text>
            <TouchableOpacity 
              style={styles.heroButtonPrimary}
              onPress={() => navigation.navigate('Movies')}
              activeOpacity={0.8}
            >
              <Text style={styles.heroButtonPrimaryText}>XEM PHIM NGAY</Text>
            </TouchableOpacity>
          </View>
          
          {/* Mô hình 3D bên phải */}
          <View style={styles.heroModelContainer}>
            <Hero3D 
              modelPath="movie_magic_clapboard.glb"
              compact={true}
            />
          </View>
        </View>
      </View>
    );
  };

  const renderHotMovieCard = (movie, index) => {
    // Parse tags
    let tags = [];
    try {
      if (Array.isArray(movie.tags)) {
        tags = movie.tags;
      } else if (typeof movie.tags === 'string') {
        tags = JSON.parse(movie.tags || '[]');
      }
    } catch (e) {
      tags = [];
    }

    return (
      <TouchableOpacity
        key={movie.id}
        style={styles.hotCard}
        onPress={() => navigation.navigate('MovieDetail', { movieId: movie.id })}
        activeOpacity={0.9}
      >
        <View style={styles.hotRank}>
          <Text style={styles.hotRankText}>{index + 1}</Text>
        </View>
        <View style={styles.hotThumb}>
          <Image
            source={{ uri: movie.poster_url || movie.poster || 'https://via.placeholder.com/200x300' }}
            style={styles.hotThumbImage}
            resizeMode="cover"
          />
          <View style={styles.hotOverlay}>
            <View style={styles.hotDetails}>
              <Text style={styles.hotTitle} numberOfLines={2}>{movie.title}</Text>
              <Text style={styles.hotRating}>{movie.rating}★</Text>
              {tags.length > 0 && (
                <Text style={styles.hotTags} numberOfLines={1}>
                  {tags.slice(0, 2).join(' • ')}
                </Text>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderMovieCard = (movie) => {
    // Parse tags
    let tags = [];
    try {
      if (Array.isArray(movie.tags)) {
        tags = movie.tags;
      } else if (typeof movie.tags === 'string') {
        tags = JSON.parse(movie.tags || '[]');
      }
    } catch (e) {
      tags = [];
    }

    return (
      <TouchableOpacity
        key={movie.id}
        style={styles.movieCard}
        onPress={() => navigation.navigate('MovieDetail', { movieId: movie.id })}
        activeOpacity={0.9}
      >
        <View style={styles.movieCardImageWrap}>
          <Image
            source={{ uri: movie.poster_url || 'https://via.placeholder.com/200x300' }}
            style={styles.movieCardImage}
            resizeMode="cover"
          />
          {(movie.is_hot || movie.hot) && (
            <View style={styles.hotChip}>
              <Text style={styles.hotChipText}>🔥 Hot</Text>
            </View>
          )}
          <View style={styles.ratingChip}>
            <Text style={styles.ratingChipText}>{movie.rating}★</Text>
          </View>
        </View>
        <View style={styles.movieCardContent}>
          <Text style={styles.movieCardTitle} numberOfLines={1}>
            {movie.title}
          </Text>
          <View style={styles.movieCardMeta}>
            <Text style={styles.movieCardMetaText}>{movie.duration} phút</Text>
          </View>
          {tags.length > 0 && (
            <Text style={styles.movieCardTags} numberOfLines={1}>
              {tags.slice(0, 2).join(' • ')}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderMovieSection = (title, movies, backgroundColor = '#f5f5f5') => {
    if (!movies || movies.length === 0) return null;

    return (
      <View style={[styles.movieSection, { backgroundColor }]}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.movieSlider}
        >
          {movies.map(renderMovieCard)}
        </ScrollView>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#111" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  console.log('HomeScreen render - loading:', loading, 'hotMovies:', hotMovies.length, 'nowShowing:', nowShowing.length, 'comingSoon:', comingSoon.length);

  const renderMapSection = () => {
    const iframeHtml = mapHtml || `
      <html>
        <head>
          <meta name="viewport" content="initial-scale=1.0, maximum-scale=1.0">
          <style>html, body { margin:0; padding:0; height:100%; background:#000; }</style>
        </head>
        <body style="background:#000; display:flex; align-items:center; justify-content:center;">
          <div style="color:#fff; font-family:Arial; padding:12px; text-align:center;">Đang tải bản đồ...</div>
        </body>
      </html>
    `;

    return (
      <View style={styles.mapSection}>
        <Text style={styles.mapTitle}>Địa chỉ rạp</Text>
        <Text style={styles.mapAddress}>{theaterAddress}</Text>
        <View style={styles.mapContainer}>
          <WebView
            style={styles.mapWebview}
            source={{ html: iframeHtml }}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            startInLoadingState
            allowsInlineMediaPlayback
            scrollEnabled={false}
            scalesPageToFit
          />
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero Banner - Luôn hiển thị */}
      {renderBanner()}

      {/* Top Phim Hot - Giống frontend với background image */}
      {hotMovies.length > 0 ? (
        <ImageBackground
          source={Platform.OS === 'web' 
            ? { uri: '/banners/topphim.jpg' }
            : require('../../assets/banners/topphim.jpg')
          }
          style={styles.hotFiveSection}
          imageStyle={styles.hotFiveBackground}
        >
          <View style={styles.hotFiveContent}>
            <Text style={styles.hotFiveTitle}>TOP PHIM ĐANG HOT</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hotGrid}
            >
              {hotMovies.map((movie, index) => renderHotMovieCard(movie, index))}
            </ScrollView>
          </View>
        </ImageBackground>
      ) : null}

      {/* Phim Đang Chiếu */}
      {renderMovieSection('PHIM ĐANG CHIẾU', nowShowing, '#000')}

      {/* Phim Sắp Chiếu */}
      {renderMovieSection('PHIM SẮP CHIẾU', comingSoon, '#000')}

      {/* Địa chỉ rạp & bản đồ */}
      {renderMapSection()}

      {/* Empty state nếu không có phim nào */}
      {!loading && hotMovies.length === 0 && nowShowing.length === 0 && comingSoon.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateIcon}>🎬</Text>
          <Text style={styles.emptyStateText}>Chưa có phim nào</Text>
          <Text style={styles.emptyStateSubtext}>
            Vui lòng kiểm tra:{'\n'}
            • Backend đang chạy trên http://localhost:5000{'\n'}
            • Database đã có dữ liệu phim{'\n'}
            • Console để xem lỗi chi tiết
          </Text>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  // Hero Banner với layout chia đôi - phù hợp theme app
  heroContainer: {
    width: '100%',
    height: height * 0.4,
    position: 'relative',
    backgroundColor: '#000',
    minHeight: 300,
    overflow: 'hidden',
  },
  heroBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
    // Gradient effect với overlay đỏ nhẹ
    opacity: 1,
  },
  heroContent: {
    flexDirection: 'row',
    width: '100%',
    height: '100%',
    paddingHorizontal: 16,
    paddingVertical: 24,
    zIndex: 1,
  },
  heroTextContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 12,
  },
  heroSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ff6b6b',
    letterSpacing: 1.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    lineHeight: 34,
    marginBottom: 12,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  heroDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 18,
    marginBottom: 20,
  },
  heroButtonPrimary: {
    backgroundColor: '#ff6b6b',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    alignSelf: 'flex-start',
    shadowColor: '#ff6b6b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  heroButtonPrimaryText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  heroModelContainer: {
    width: width * 0.35,
    height: '100%',
    backgroundColor: 'transparent',
  },
  // Top Phim Hot Section - Giống frontend
  hotFiveSection: {
    marginTop: 0,
    paddingTop: 40,
    paddingBottom: 40,
    position: 'relative',
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    width: '100%',
  },
  hotFiveBackground: {
    opacity: 0.3,
    resizeMode: 'cover',
  },
  hotFiveContent: {
    paddingHorizontal: 0,
  },
  hotFiveTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 32,
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderWidth: 4,
    borderColor: '#fff',
    borderRadius: 999,
    alignSelf: 'center',
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  hotGrid: {
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: 0,
  },
  hotCard: {
    width: width * 0.4,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 32,
    elevation: 8,
  },
  hotRank: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ff6b6b',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
    shadowColor: '#ff6b6b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 4,
  },
  hotRankText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#fff',
  },
  hotThumb: {
    width: '100%',
    height: width * 0.6,
    position: 'relative',
  },
  hotThumbImage: {
    width: '100%',
    height: '100%',
  },
  hotOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 16,
  },
  hotDetails: {
    // Details container
  },
  hotTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 6,
  },
  hotRating: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffd700',
    marginBottom: 4,
  },
  hotTags: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  // Movie Section
  movieSection: {
    paddingVertical: 50,
    paddingHorizontal: 0,
  },
  sectionHeader: {
    marginBottom: 32,
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderWidth: 4,
    borderColor: '#fff',
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    overflow: 'hidden',
  },
  movieSlider: {
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: 0,
  },
  // Movie Card
  movieCard: {
    width: width * 0.45,
    borderRadius: 12,
    backgroundColor: '#fff',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  movieCardImageWrap: {
    position: 'relative',
    height: width * 0.65,
    overflow: 'hidden',
  },
  movieCardImage: {
    width: '100%',
    height: '100%',
  },
  hotChip: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#ff6b6b',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 2,
  },
  hotChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  ratingChip: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 2,
  },
  ratingChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffd700',
  },
  movieCardContent: {
    padding: 16,
  },
  movieCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    marginBottom: 8,
  },
  movieCardMeta: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  movieCardMetaText: {
    fontSize: 13,
    color: '#666',
  },
  movieCardTags: {
    fontSize: 12,
    color: '#111',
    fontWeight: '600',
    marginTop: 4,
  },
  emptySection: {
    padding: 40,
    alignItems: 'center',
    backgroundColor: '#000',
  },
  emptyText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  emptyState: {
    padding: 60,
    alignItems: 'center',
    backgroundColor: '#000',
    minHeight: 300,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 22,
  },
  mapSection: {
    backgroundColor: '#000',
    padding: 20,
    marginTop: 0,
    marginBottom: 32,
  },
  mapTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 6,
  },
  mapAddress: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 12,
  },
  mapContainer: {
    height: 280,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#222',
  },
  mapWebview: {
    flex: 1,
  },
});

export default HomeScreen;
