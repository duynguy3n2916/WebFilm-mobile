import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Dimensions,
  FlatList,
} from 'react-native';
import { movieService } from '../services/movieService';

const { width } = Dimensions.get('window');

const MoviesScreen = ({ navigation }) => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [genreFilter, setGenreFilter] = useState('Tất cả');

  useEffect(() => {
    loadMovies();
  }, []);

  const loadMovies = async () => {
    try {
      const data = await movieService.getAllMovies();
      setMovies(data);
    } catch (error) {
      console.error('Error loading movies:', error);
    } finally {
      setLoading(false);
    }
  };

  const allGenres = useMemo(() => {
    if (!movies || movies.length === 0) return ['Tất cả'];
    const set = new Set();
    movies.forEach((m) => {
      const tags = Array.isArray(m.tags) ? m.tags : JSON.parse(m.tags || '[]');
      tags.forEach((t) => set.add(t));
    });
    return ['Tất cả', ...Array.from(set)];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    if (!movies || movies.length === 0) return [];
    return movies.filter((m) => {
      const tags = Array.isArray(m.tags) ? m.tags : JSON.parse(m.tags || '[]');
      const okG = genreFilter === 'Tất cả' || tags.includes(genreFilter);
      const okS =
        statusFilter === 'Tất cả' ||
        (statusFilter === 'Đang chiếu'
          ? m.status === 'now'
          : m.status === 'soon');
      const text = (m.title + ' ' + tags.join(' ')).toLowerCase();
      const okQ = searchQuery.trim() === '' || text.includes(searchQuery.trim().toLowerCase());
      return okG && okS && okQ;
    });
  }, [movies, genreFilter, statusFilter, searchQuery]);

  const getResultTitle = () => {
    if (filteredMovies.length === 0) return 'Không tìm thấy phim nào';
    if (genreFilter !== 'Tất cả' && statusFilter !== 'Tất cả') {
      return `🎬 ${filteredMovies.length} phim ${genreFilter} ${statusFilter.toLowerCase()}`;
    }
    if (genreFilter !== 'Tất cả') {
      return `🎭 ${filteredMovies.length} phim thể loại ${genreFilter}`;
    }
    if (statusFilter !== 'Tất cả') {
      return `📅 ${filteredMovies.length} phim ${statusFilter.toLowerCase()}`;
    }
    if (searchQuery.trim()) {
      return `🔍 ${filteredMovies.length} kết quả cho "${searchQuery}"`;
    }
    return `🎬 Tất cả ${filteredMovies.length} phim`;
  };

  const clearFilters = () => {
    setGenreFilter('Tất cả');
    setStatusFilter('Tất cả');
    setSearchQuery('');
  };

  const hasActiveFilters = genreFilter !== 'Tất cả' || statusFilter !== 'Tất cả' || searchQuery.trim() !== '';

  const renderMovieCard = ({ item: movie }) => (
    <TouchableOpacity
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
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#111" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Khám phá phim</Text>
        <Text style={styles.headerSubtitle}>Tìm kiếm và lọc phim theo sở thích của bạn</Text>
      </View>

      {/* Filters Container */}
      <View style={styles.filtersContainer}>
        {/* Search */}
        <View style={styles.searchSection}>
          <View style={styles.searchWrapper}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm phim theo tên hoặc thể loại..."
              placeholderTextColor="#9ca3af"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity style={styles.clearSearch} onPress={() => setSearchQuery('')}>
                <Text style={styles.clearSearchText}>×</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Status Filter */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Trạng thái:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterButtons}>
            {['Tất cả', 'Đang chiếu', 'Sắp chiếu'].map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.filterButton, statusFilter === s && styles.filterButtonActive]}
                onPress={() => setStatusFilter(s)}
              >
                <Text style={[styles.filterButtonText, statusFilter === s && styles.filterButtonTextActive]}>
                 {s}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Genre Filter */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Thể loại:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterButtons}>
            {allGenres.map((g) => (
              <TouchableOpacity
                key={g}
                style={[styles.filterButton, genreFilter === g && styles.filterButtonActive]}
                onPress={() => setGenreFilter(g)}
              >
                <Text style={[styles.filterButtonText, genreFilter === g && styles.filterButtonTextActive]}>
                  {g}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <View style={styles.filterActions}>
            <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
              <Text style={styles.clearFiltersButtonText}>Xóa bộ lọc</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Results */}
      <View style={styles.resultsSection}>
        <Text style={styles.resultsTitle}>{getResultTitle()}</Text>

        {filteredMovies.length > 0 ? (
          <FlatList
            data={filteredMovies}
            renderItem={renderMovieCard}
            keyExtractor={(item) => item.id.toString()}
            numColumns={2}
            columnWrapperStyle={styles.movieRow}
            contentContainerStyle={styles.moviesGrid}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.noResults}>
            <Text style={styles.noResultsIcon}>😔</Text>
            <Text style={styles.noResultsTitle}>Không tìm thấy phim nào</Text>
            <Text style={styles.noResultsText}>Hãy thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</Text>
            <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
              <Text style={styles.clearFiltersButtonText}>Xóa bộ lọc</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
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
  // Header
  header: {
    paddingVertical: 32,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  // Filters Container
  filtersContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  searchSection: {
    marginBottom: 20,
  },
  searchWrapper: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: 16,
    fontSize: 18,
    zIndex: 2,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 14,
    paddingLeft: 48,
    paddingRight: 40,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    backgroundColor: '#fff',
    fontSize: 16,
    color: '#111',
  },
  clearSearch: {
    position: 'absolute',
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearSearchText: {
    fontSize: 18,
    color: '#6b7280',
  },
  filterGroup: {
    marginBottom: 20,
  },
  filterLabel: {
    fontWeight: '600',
    color: '#374151',
    fontSize: 14,
    marginBottom: 12,
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  filterButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 22,
    backgroundColor: '#fff',
  },
  filterButtonActive: {
    backgroundColor: '#111',
    borderColor: 'transparent',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  filterActions: {
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  clearFiltersButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderWidth: 2,
    borderColor: '#111',
    borderRadius: 20,
    backgroundColor: '#fff',
  },
  clearFiltersButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
  },
  // Results
  resultsSection: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  resultsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
  },
  moviesGrid: {
    gap: 16,
  },
  movieRow: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  // Movie Card
  movieCard: {
    width: (width - 48) / 2,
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
    marginBottom: 12,
  },
  movieCardMetaText: {
    fontSize: 13,
    color: '#666',
  },
  // No Results
  noResults: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    marginTop: 20,
  },
  noResultsIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  noResultsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  noResultsText: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 24,
    textAlign: 'center',
  },
});

export default MoviesScreen;
