import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ImageBackground,
  Dimensions,
} from 'react-native';
import { comboService } from '../services/comboService';
import { cartService } from '../services/cartService';
import { useAuth } from '../context/AuthContext';

const { width } = Dimensions.get('window');

const FoodsScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [combos, setCombos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    loadCombos();
  }, []);

  const loadCombos = async () => {
    try {
      setLoading(true);
      const combosData = await comboService.getAllCombos();
      setCombos(Array.isArray(combosData) ? combosData : []);
    } catch (error) {
      console.error('Lỗi load combos:', error);
      // Fallback về empty array nếu có lỗi
      setCombos([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter combos theo search và type
  const filteredCombos = combos.filter(combo => {
    const matchesSearch = combo.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         combo.items?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || combo.type === filterType;
    return matchesSearch && matchesType;
  });

  const getFoodIcon = (name) => {
    if (name?.toLowerCase().includes('bắp')) return '🍿';
    if (name?.toLowerCase().includes('coca') || name?.toLowerCase().includes('nước')) return '🥤';
    return '🍿';
  };

  const formatMoney = (value) => {
    const n = Number(value || 0);
    return n.toLocaleString('vi-VN', { maximumFractionDigits: 0 }) + 'đ';
  };

  const handleAddItem = async (item) => {
    if (!user) {
      Alert.alert(
        'Cần đăng nhập',
        'Vui lòng đăng nhập để thêm món vào giỏ hàng',
        [
          { text: 'Hủy', style: 'cancel' },
          { 
            text: 'Đăng nhập', 
            onPress: () => navigation.navigate('Auth', { screen: 'Login' })
          }
        ]
      );
      return;
    }

    try {
      await cartService.addToCart({
        item_id: item.id,
        item_type: 'combo',
        name: item.name,
        price: item.price,
        quantity: 1,
      });
      Alert.alert('Thành công', `${item.name} đã được thêm vào giỏ hàng`);
    } catch (error) {
      console.error('Lỗi thêm vào giỏ:', error);
      Alert.alert('Lỗi', 'Không thể thêm món vào giỏ hàng. Vui lòng thử lại.');
    }
  };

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
        <Text style={styles.title}>🍿 Đồ ăn & Đồ uống</Text>
        <Text style={styles.subtitle}>Làm phong phú trải nghiệm xem phim của bạn</Text>
      </View>

      {/* Search và Filter */}
      <View style={styles.filtersSection}>
        <View style={styles.searchWrapper}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm đồ ăn, đồ uống..."
            placeholderTextColor="#9ca3af"
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity onPress={() => setSearchTerm('')} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>×</Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterButtons}
        >
          {['all', 'combo', 'food', 'drink'].map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.filterButton,
                filterType === type && styles.filterButtonActive
              ]}
              onPress={() => setFilterType(type)}
            >
              <Text style={[
                styles.filterButtonText,
                filterType === type && styles.filterButtonTextActive
              ]}>
                {type === 'all' ? '📋 Tất cả' :
                 type === 'combo' ? '🍿 Combo' :
                 type === 'food' ? '🍿 Đồ ăn' : '🥤 Đồ uống'}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Foods Grid */}
      {filteredCombos.length > 0 ? (
        <View style={styles.foodsGrid}>
          {filteredCombos.map((item) => (
            <View key={item.id} style={styles.foodCard}>
              <View style={styles.foodIconContainer}>
                <Text style={styles.foodIcon}>{getFoodIcon(item.name)}</Text>
              </View>
              
              <View style={styles.foodContent}>
                <Text style={styles.foodName}>{item.name}</Text>
                <Text style={styles.foodDescription} numberOfLines={2}>
                  {item.items || item.description || ''}
                </Text>
                
                <Text style={styles.foodPrice}>{formatMoney(item.price)}</Text>
                
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => handleAddItem(item)}
                >
                  <Text style={styles.addButtonIcon}>➕</Text>
                  <Text style={styles.addButtonText}>Thêm vào giỏ</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.foodBadge}>
                <Text style={styles.foodBadgeText}>
                  {item.type === 'combo' ? 'Combo' : 
                   item.type === 'food' ? 'Đồ ăn' : 'Đồ uống'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.noResults}>
          <Text style={styles.noResultsIcon}>🍿</Text>
          <Text style={styles.noResultsTitle}>Không tìm thấy món nào</Text>
          <Text style={styles.noResultsText}>
            Hãy thử thay đổi từ khóa tìm kiếm hoặc bộ lọc
          </Text>
          <TouchableOpacity
            style={styles.resetButton}
            onPress={() => {
              setSearchTerm('');
              setFilterType('all');
            }}
          >
            <Text style={styles.resetButtonText}>Xóa bộ lọc</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Tips */}
      <View style={styles.tipsSection}>
        <Text style={styles.tipIcon}>💡</Text>
        <Text style={styles.tipText}>
          <Text style={styles.tipBold}>Mẹo nhỏ:</Text> Mua combo sẽ tiết kiệm hơn khi mua riêng lẻ!
        </Text>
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
  header: {
    padding: 20,
    paddingTop: 40,
    paddingBottom: 16,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  filtersSection: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 16,
  },
  clearButton: {
    padding: 4,
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '300',
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  filterButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  filterButtonActive: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  filterButtonText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    fontWeight: '600',
  },
  filterButtonTextActive: {
    color: '#000',
  },
  foodsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
    paddingBottom: 20,
  },
  foodCard: {
    width: (width - 44) / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    position: 'relative',
    marginBottom: 8,
  },
  foodIconContainer: {
    alignItems: 'center',
    marginBottom: 12,
  },
  foodIcon: {
    fontSize: 48,
  },
  foodContent: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 6,
    textAlign: 'center',
  },
  foodDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 12,
    textAlign: 'center',
    minHeight: 32,
  },
  foodPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fbbf24',
    marginBottom: 12,
    textAlign: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  addButtonIcon: {
    fontSize: 14,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  foodBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  foodBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  noResults: {
    padding: 40,
    alignItems: 'center',
  },
  noResultsIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  noResultsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  noResultsText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 20,
  },
  resetButton: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  resetButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '600',
  },
  tipsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  tipIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
  },
  tipBold: {
    fontWeight: '700',
  },
});

export default FoodsScreen;

