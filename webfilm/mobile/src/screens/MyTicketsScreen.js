import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';

const MyTicketsScreen = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedTickets, setExpandedTickets] = useState(new Set());

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    if (!user?.id) return;

    try {
      const data = await bookingService.getUserBookings(user.id);
      setBookings(data);
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadBookings();
  };

  const toggleTicket = (index) => {
    const newExpanded = new Set(expandedTickets);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedTickets(newExpanded);
  };

  const formatMoney = (v) => {
    const n = Number(v || 0);
    return n.toLocaleString('vi-VN', { maximumFractionDigits: 0 }) + 'đ';
  };

  const renderTicketCard = (ticket, index) => {
    const isExpanded = expandedTickets.has(index);
    const combos = Array.isArray(ticket.combos) ? ticket.combos : [];
    const comboTotal = combos.reduce(
      (s, c) => s + Number(c?.price || 0) * Number(c?.quantity || 1),
      0
    );
    const seats = Array.isArray(ticket.seats) ? ticket.seats : [];
    const seatTotal = Math.max(0, Number(ticket.total || 0) - comboTotal);
    const headerTotal = Number(ticket.total) || seatTotal + comboTotal;

    return (
      <View key={index} style={styles.ticketCard}>
        <View style={styles.ticketHeader}>
          <Image
            source={{
              uri: ticket.poster || 'https://images.unsplash.com/photo-1529101091764-c3526daf38fe?q=80&w=1200&auto=format&fit=crop',
            }}
            style={styles.ticketPoster}
            resizeMode="cover"
          />
          <View style={styles.ticketInfo}>
            <Text style={styles.ticketTitle}>{ticket.title}</Text>
            <View style={styles.ticketMeta}>
              <Text style={styles.ticketMetaItem}>
                Ngày: {new Date(ticket.day).toLocaleDateString('vi-VN')}
              </Text>
              <Text style={styles.ticketMetaItem}>Giờ: {ticket.time}</Text>
              <Text style={styles.ticketMetaItem}>Phòng: {ticket.room}</Text>
              <Text style={styles.ticketMetaItem}>
                  Ghế: {seats.length > 0 ? seats.join(', ') : '—'}
              </Text>
            </View>
          </View>
          <View style={styles.ticketActions}>
            <Text style={styles.ticketPrice}>{formatMoney(headerTotal)}</Text>
            <TouchableOpacity
              style={styles.detailsButton}
              onPress={() => toggleTicket(index)}
            >
              <Text style={styles.detailsButtonText}>
                {isExpanded ? 'Ẩn chi tiết' : 'Xem chi tiết'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {isExpanded && (
          <View style={styles.ticketDetails}>
            <View style={styles.detailsHeader}>
              <Text style={styles.detailsHeaderText}> Chi tiết vé</Text>
            </View>
            <View style={styles.detailsContent}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Phim:</Text>
                <Text style={styles.detailValue}>{ticket.title}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Thời gian:</Text>
                <Text style={styles.detailValue}>
                  {new Date(ticket.day).toLocaleDateString('vi-VN')} • {ticket.time} • Phòng{' '}
                  {ticket.room}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ghế:</Text>
                <Text style={styles.detailValue}>
                  {seats.length > 0 ? seats.join(', ') : '—'}
                </Text>
              </View>

              {combos.length > 0 && (
                <View style={styles.combosSection}>
                  <Text style={styles.combosTitle}>🍿 Combo đã mua</Text>
                  {combos.map((c, i) => (
                    <View key={i} style={styles.comboItem}>
                      <Text style={styles.comboName}>
                        {c.name}
                        {Number(c?.quantity || 1) > 1 ? ` × ${Number(c.quantity)}` : ''}
                      </Text>
                      <Text style={styles.comboPrice}>
                        {formatMoney(Number(c?.price || 0) * Number(c?.quantity || 1))}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Giá vé:</Text>
                <View style={styles.detailValueRow}>
                  <Text>{seats.length} ghế</Text>
                  <Text style={styles.comboPrice}>{formatMoney(seatTotal)}</Text>
                </View>
              </View>
              {comboTotal > 0 && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Giá combo:</Text>
                  <Text style={styles.comboPrice}>{formatMoney(comboTotal)}</Text>
                </View>
              )}

              <View style={styles.totalSection}>
                <Text style={styles.totalLabel}>Tổng đã trả:</Text>
                <Text style={styles.totalValue}>{formatMoney(headerTotal)}</Text>
              </View>
            </View>
          </View>
        )}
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

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#111" />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🎫 Vé đã mua</Text>
      </View>

      {bookings.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🎬</Text>
          <Text style={styles.emptyTitle}>Chưa có vé nào</Text>
          <Text style={styles.emptyText}>Hãy đặt vé để xem phim yêu thích của bạn!</Text>
        </View>
      ) : (
        <View style={styles.ticketsContainer}>
          {bookings.map((ticket, index) => renderTicketCard(ticket, index))}
        </View>
      )}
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
    paddingTop: 60,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  ticketsContainer: {
    padding: 16,
    gap: 16,
  },
  ticketCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  ticketHeader: {
    flexDirection: 'row',
    gap: 16,
    padding: 20,
    alignItems: 'center',
  },
  ticketPoster: {
    width: 80,
    height: 100,
    borderRadius: 12,
  },
  ticketInfo: {
    flex: 1,
  },
  ticketTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
  },
  ticketMeta: {
    gap: 4,
  },
  ticketMetaItem: {
    fontSize: 14,
    color: '#64748b',
  },
  ticketActions: {
    alignItems: 'flex-end',
    gap: 12,
  },
  ticketPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#059669',
  },
  detailsButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#111',
    backgroundColor: '#fff',
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
  },
  ticketDetails: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    padding: 20,
  },
  detailsHeader: {
    marginBottom: 16,
  },
  detailsHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  detailsContent: {
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  detailLabel: {
    fontWeight: '600',
    color: '#111',
    minWidth: 80,
    fontSize: 14,
  },
  detailValue: {
    color: '#111',
    fontSize: 14,
    flex: 1,
  },
  detailValueRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  combosSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  combosTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  comboItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    marginBottom: 6,
  },
  comboName: {
    fontSize: 14,
    color: '#111',
  },
  comboPrice: {
    fontWeight: '600',
    color: '#059669',
    fontSize: 14,
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: '#e2e8f0',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#059669',
  },
  emptyState: {
    alignItems: 'center',
    padding: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
});

export default MyTicketsScreen;
