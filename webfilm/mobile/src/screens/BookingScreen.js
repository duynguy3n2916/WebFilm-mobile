import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
  Platform,
  Modal,
  Image,
} from 'react-native';
import { seatService } from '../services/seatService';
import { bookingService } from '../services/bookingService';
import { comboService } from '../services/comboService';
import { useAuth } from '../context/AuthContext';

const { width, height } = Dimensions.get('window');
// Tính toán kích thước ghế động dựa trên số cột và chiều rộng màn hình
// Sẽ được tính lại sau khi load seats
let SEAT_SIZE = width < 360 ? 24 : 28;
let SEAT_MARGIN = width < 360 ? 2 : 3;

const SANDBOX_GATEWAYS = [
  {
    id: 'vnpay',
    name: 'VNPay',
    desc: 'Thanh toán thử qua VNPay QR.',
    logo: require('../../assets/logos/vnpay.jpg'),
  },
  {
    id: 'qr',
    name: 'QR Pay',
    desc: 'Quét/nhấn QR giả lập, auto thành công.',
    logo: require('../../assets/qr-sandbox.png'),
  },
  {
    id: 'momo',
    name: 'MoMo',
    desc: 'Ví MoMo môi trường thử (OTP giả).',
    logo: require('../../assets/logos/momo.png'),
  },
  {
    id: 'zalopay',
    name: 'ZaloPay',
    desc: 'ZaloPay môi trường thử, không trừ tiền.',
    logo: require('../../assets/logos/zalo.png'),
  },
];

const BookingScreen = ({ route, navigation }) => {
  const { movie, showtime } = route.params;
  const { user, refreshUser } = useAuth();
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [roomInfo, setRoomInfo] = useState(null);
  const [rows, setRows] = useState([]);
  const [cols, setCols] = useState([]);
  const [userBookings, setUserBookings] = useState([]);
  const [combos, setCombos] = useState([]);
  const [selectedCombos, setSelectedCombos] = useState([]);
  const [loadingCombos, setLoadingCombos] = useState(false);
  const [seatSize, setSeatSize] = useState(28);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState('vnpay');
  const [pendingBooking, setPendingBooking] = useState(null);
  const [ticketLink, setTicketLink] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [gatewayLogoError, setGatewayLogoError] = useState({});
  const zoomScrollViewRef = useRef(null);

  useEffect(() => {
    loadSeats();
    loadUserBookings();
    loadCombos();
  }, []);

  // Reset lựa chọn khi đổi suất chiếu/phim để tránh trùng từ phiên trước
  useEffect(() => {
    setSelectedSeats([]);
    setSelectedCombos([]);
    setPendingBooking(null);
  }, [showtime?.id, movie?.id]);

  // Luôn reload bookings của user khi đổi suất chiếu/phim để tránh dữ liệu cũ
  useEffect(() => {
    loadUserBookings();
  }, [showtime?.id, movie?.id, user?.id]);

  const loadUserBookings = async () => {
    if (!user?.id) return;
    try {
      const bookings = await bookingService.getUserBookings(user.id);
      setUserBookings(Array.isArray(bookings) ? bookings : []);
    } catch (error) {
      console.error('Error loading user bookings:', error);
    }
  };

  const loadCombos = async () => {
    try {
      setLoadingCombos(true);
      const combosData = await comboService.getAllCombos();
      setCombos(Array.isArray(combosData) ? combosData : []);
    } catch (error) {
      console.error('Error loading combos:', error);
      setCombos([]);
    } finally {
      setLoadingCombos(false);
    }
  };

  const loadSeats = async () => {
    try {
      const response = await seatService.getSeatsByShowtime(showtime.id);
      const seatsData = response.seats || [];
      setSeats(seatsData);
      
      // Luôn infer từ dữ liệu ghế thực tế từ database
      if (seatsData.length > 0) {
        const inferred = inferLayoutFromSeats(seatsData);
        setRoomInfo({
          roomNumber: showtime.room_number || '',
          totalSeats: seatsData.length,
          rows: inferred.rows,
          cols: inferred.cols,
          layout: `${inferred.rows}x${inferred.cols}`,
        });
        setRows(inferred.rowLabels);
        setCols(inferred.colNumbers);
        
        // Tính toán kích thước ghế để fit vào màn hình
        calculateSeatSize(inferred.colNumbers.length);
      }
    } catch (error) {
      console.error('Error loading seats:', error);
      Alert.alert('Lỗi', 'Không thể tải thông tin ghế');
    } finally {
      setLoading(false);
    }
  };

  const generateSeatLayout = (roomInfo) => {
    const { rows: totalRows, cols: totalCols } = roomInfo;
    
    const newRows = [];
    for (let i = 0; i < totalRows; i++) {
      if (i < 26) {
        newRows.push(String.fromCharCode(65 + i));
      } else {
        const firstChar = String.fromCharCode(65 + Math.floor(i / 26) - 1);
        const secondChar = String.fromCharCode(65 + (i % 26));
        newRows.push(firstChar + secondChar);
      }
    }
    
    // Tính toán số cột tối đa có thể hiển thị trên màn hình
    // Trừ đi width cho row label (26) và margin (20)
    const availableWidth = width - 32 - 26 - 20; // container padding + row label + margins
    const seatWidthWithMargin = SEAT_SIZE + (SEAT_MARGIN * 2);
    const maxColsPerRow = Math.floor(availableWidth / seatWidthWithMargin);
    
    // Sử dụng số cột nhỏ hơn giữa totalCols và maxColsPerRow
    const colsToShow = Math.min(totalCols, maxColsPerRow || totalCols);
    const newCols = Array.from({ length: colsToShow }, (_, i) => i + 1);
    setRows(newRows);
    setCols(newCols);
  };

  const calculateSeatSize = (numCols) => {
    if (!numCols || numCols === 0) {
      setSeatSize(28);
      return;
    }
    
    // Tính toán dựa trên chiều rộng màn hình
    // Trừ đi: container padding (24), row label (26 + margin 6), padding row (8), zoom container padding (16), seats layout padding (16)
    const containerPadding = 32; // padding của seatsContainer (16 mỗi bên)
    const rowLabelWidth = 26 + 6; // width + marginRight của rowLabel
    const rowPadding = 8; // paddingHorizontal của seatRow (4 mỗi bên)
    const zoomPadding = 16; // padding của zoomContentContainer (8 mỗi bên)
    const seatsLayoutPadding = 16; // padding của seatsLayout (8 mỗi bên)
    const totalFixedWidth = containerPadding + rowLabelWidth + rowPadding + zoomPadding + seatsLayoutPadding;
    
    // Margin giữa các ghế: mỗi ghế có marginHorizontal 2, tổng margin = (numCols - 1) * 4 + 4
    // Vì mỗi ghế có marginHorizontal 2px, nên tổng = numCols * 4
    const marginsBetween = numCols * 4;
    
    // Chiều rộng khả dụng cho các ghế
    const availableWidth = width - totalFixedWidth - marginsBetween;
    
    // Tính kích thước ghế tối ưu
    const optimalSize = availableWidth / numCols;
    
    // Giới hạn kích thước hợp lý: tối thiểu 18px, tối đa 32px
    const finalSize = Math.max(18, Math.min(32, Math.floor(optimalSize)));
    
    setSeatSize(finalSize);
    console.log(`Calculated seat size: ${finalSize}px for ${numCols} cols (available width: ${availableWidth})`);
  };

  const inferLayoutFromSeats = (seatsData) => {
    const rowMap = new Map(); // Map<rowLabel, Set<colNumbers>>
    
    // Parse tất cả seat_code để lấy rows và cols thực tế
    for (const s of seatsData) {
      const code = s.seat_code || '';
      const rowMatch = code.match(/^([A-Z]+)/i);
      const colMatch = code.match(/(\d+)$/);
      
      if (rowMatch && colMatch) {
        const rowLabel = rowMatch[1].toUpperCase();
        const colNum = parseInt(colMatch[1], 10);
        
        if (!rowMap.has(rowLabel)) {
          rowMap.set(rowLabel, new Set());
        }
        rowMap.get(rowLabel).add(colNum);
      }
    }
    
    // Sắp xếp rows theo thứ tự tự nhiên (A, B, C... hoặc theo thứ tự xuất hiện)
    const rowLabels = Array.from(rowMap.keys()).sort((a, b) => {
      // Sắp xếp: A < B < ... < Z < AA < AB...
      if (a.length !== b.length) {
        return a.length - b.length;
      }
      return a.localeCompare(b);
    });
    
    // Lấy tất cả các cột số từ tất cả các dãy
    const allCols = new Set();
    rowMap.forEach((cols) => {
      cols.forEach(col => allCols.add(col));
    });
    
    const colNumbers = Array.from(allCols).sort((a, b) => a - b);
    const maxCol = colNumbers.length > 0 ? Math.max(...colNumbers) : 0;
    
    return { 
      rows: rowLabels.length || 1, 
      cols: maxCol || Math.ceil(Math.sqrt(seatsData.length * 1.2)),
      rowLabels: rowLabels.length ? rowLabels : ['A'],
      colNumbers: colNumbers.length > 0 ? colNumbers : Array.from({ length: maxCol }, (_, i) => i + 1)
    };
  };

  const getSeatByCode = (code) => {
    return seats.find((s) => s.seat_code === code);
  };

  const toggleSeat = (seatCode) => {
    const seat = getSeatByCode(seatCode);
    if (!seat || !seat.is_available) {
      return;
    }

    if (selectedSeats.includes(seatCode)) {
      setSelectedSeats(selectedSeats.filter((s) => s !== seatCode));
    } else {
      setSelectedSeats([...selectedSeats, seatCode]);
    }
  };

  const normalizeId = (value) => {
    if (value === null || value === undefined) return null;
    // So sánh theo string để tránh lệch kiểu number/string
    return String(value);
  };

  const getBookingShowtimeId = (booking) => {
    return (
      booking?.showtime_id ??
      booking?.showtimeId ??
      booking?.show_time_id ??
      booking?.show_timeId ??
      null
    );
  };

  const getBookingMovieId = (booking) => {
    return booking?.movie_id ?? booking?.movieId ?? null;
  };

  const getBookingDate = (booking) => {
    return booking?.day ?? booking?.show_date ?? booking?.showDate ?? null;
  };

  const getBookingTime = (booking) => {
    return booking?.time ?? booking?.show_time ?? booking?.showTime ?? null;
  };

  const isSameShowtimeBooking = (booking) => {
    if (!booking) return false;

    const bookingShowtimeId = normalizeId(getBookingShowtimeId(booking));
    const currentShowtimeId = normalizeId(showtime?.id);

    // Nếu backend trả showtimeId thì so khớp chính xác
    if (bookingShowtimeId && currentShowtimeId) {
      return bookingShowtimeId === currentShowtimeId;
    }

    // Fallback chặt chẽ: yêu cầu đủ movieId + day + time mới tính là cùng suất
    const bookingMovieId = normalizeId(getBookingMovieId(booking));
    const currentMovieId = normalizeId(movie?.id);
    const bookingDay = getBookingDate(booking);
    const bookingTime = getBookingTime(booking);

    if (bookingMovieId && currentMovieId && bookingDay && bookingTime && showtime?.show_date && showtime?.show_time) {
      return (
        bookingMovieId === currentMovieId &&
        bookingDay === showtime.show_date &&
        bookingTime === showtime.show_time
      );
    }

    // Thiếu thông tin thì coi như KHÁC suất để tránh false-positive
    return false;
  };

  const checkDuplicateBooking = () => {
    if (!user?.id || userBookings.length === 0) {
      return { isDuplicate: false };
    }

    const existingBookings = userBookings.filter((booking) => {
      // Bỏ qua booking đã hủy nếu backend có status
      if (booking.status && ['cancelled', 'canceled', 'refunded'].includes(String(booking.status).toLowerCase())) {
        return false;
      }
      return isSameShowtimeBooking(booking);
    });

    if (existingBookings.length > 0) {
      const allBookedSeats = existingBookings.flatMap((booking) => booking.seats || []);
      const duplicateSeats = selectedSeats.filter((seat) => allBookedSeats.includes(seat));

      if (duplicateSeats.length > 0) {
        return {
          isDuplicate: true,
          message: `Bạn đã đặt ghế ${duplicateSeats.join(', ')} cho suất chiếu này rồi. Vui lòng chọn ghế khác.`,
        };
      }
    }

    return { isDuplicate: false };
  };

  const calculateTotals = () => {
    const seatPrice = showtime.price || 85000;
    const seatsTotal = selectedSeats.length * seatPrice;
    const combosTotal = selectedCombos.reduce((sum, combo) => {
      return sum + (Number(combo.price || 0) * Number(combo.quantity || 1));
    }, 0);
    
    const membershipDiscount = getMembershipDiscount();
    const subtotal = seatsTotal + combosTotal;
    const discountAmount = Math.floor((subtotal * membershipDiscount.percentage) / 100);
    const totalAmount = subtotal - discountAmount;

    return { seatPrice, seatsTotal, combosTotal, membershipDiscount, subtotal, discountAmount, totalAmount };
  };

  const handleBookingPress = () => {
    if (selectedSeats.length === 0) {
      Alert.alert('Lỗi', 'Vui lòng chọn ít nhất một ghế');
      return;
    }

    const duplicateCheck = checkDuplicateBooking();
    if (duplicateCheck.isDuplicate) {
      Alert.alert('Lỗi', duplicateCheck.message);
      return;
    }

    const totals = calculateTotals();
    setTicketLink(`https://sandbox.webfilm.vn/ticket/${showtime.id}`);
    setShowQr(false);
    setPendingBooking({
      showtimeId: showtime.id,
      seats: selectedSeats,
      combos: selectedCombos,
      totalAmount: totals.totalAmount,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      membershipDiscount: totals.membershipDiscount,
    });
    setPaymentModalVisible(true);
  };

  const simulateSandboxPayment = (gateway, amount) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          status: 'success',
          transactionId: `${gateway}-${Date.now()}`,
          amount,
        });
      }, 900);
    });
  };

  const confirmSandboxPayment = async () => {
    if (!pendingBooking) {
      return;
    }

    setPaymentProcessing(true);
    try {
      const paymentResult = await simulateSandboxPayment(selectedGateway, pendingBooking.totalAmount);
      if (paymentResult.status !== 'success') {
        throw new Error(paymentResult.message || 'Thanh toán sandbox thất bại');
      }

      await handleBooking(pendingBooking);
    } catch (error) {
      Alert.alert('Thanh toán thất bại', error.message || 'Không thể hoàn tất thanh toán thử.');
    } finally {
      setPaymentProcessing(false);
      setPaymentModalVisible(false);
      setShowQr(false);
    }
  };

  const handleBooking = async (bookingPayload) => {
    const totals = calculateTotals();
    const payload = bookingPayload || {
      showtimeId: showtime.id,
      seats: selectedSeats,
      combos: selectedCombos,
      totalAmount: totals.totalAmount,
    };

    if (!payload?.seats?.length) {
      Alert.alert('Lỗi', 'Vui lòng chọn ít nhất một ghế');
      return;
    }

    const duplicateCheck = checkDuplicateBooking();
    if (duplicateCheck.isDuplicate) {
      Alert.alert('Lỗi', duplicateCheck.message);
      return;
    }

    setBooking(true);
    try {
      await bookingService.createBooking({
        showtimeId: payload.showtimeId,
        seats: payload.seats,
        combos: payload.combos,
        totalAmount: payload.totalAmount,
      });

      // Refresh user data từ server để cập nhật points và membership_level
      try {
        if (refreshUser) {
          await refreshUser();
        }
      } catch (error) {
        console.error('Error refreshing user:', error);
        // Không block việc đặt vé nếu refresh user thất bại
      }
      // Reload bookings để màn Tickets cập nhật
      try {
        await loadUserBookings();
      } catch (e) {
        console.error('Error reloading bookings after payment:', e);
      }

      // Navigate trực tiếp đến màn hình vé đã đặt
      navigation.navigate('Tickets', { refresh: Date.now() });
      
      Alert.alert('Thành công', 'Đặt vé thành công! Điểm tích lũy đã được cập nhật.');
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Đặt vé thất bại, vui lòng thử lại';
      
      // Kiểm tra nếu lỗi là do trùng lặp
      if (errorMessage.includes('đã được đặt') || errorMessage.includes('duplicate') || errorMessage.includes('trùng')) {
        Alert.alert('Lỗi', 'Ghế này đã được đặt rồi. Vui lòng chọn ghế khác.');
      } else {
        Alert.alert('Lỗi', errorMessage);
      }
    } finally {
      setBooking(false);
    }
  };

  const renderGatewayLogo = (gateway) => {
    const errored = gatewayLogoError[gateway.id];
    if (!errored && gateway.logo) {
      return (
        <Image
          source={gateway.logo}
          style={styles.gatewayLogo}
          resizeMode="contain"
          onError={() => setGatewayLogoError((prev) => ({ ...prev, [gateway.id]: true }))}
        />
      );
    }
    // Fallback chữ nếu logo lỗi/không có
    const short = gateway.name?.split(' ')?.[0] || gateway.id?.toUpperCase() || 'PAY';
    const colorMap = {
      vnpay: '#0d6efd',
      momo: '#a50064',
      zalopay: '#0ea5e9',
      qr: '#111',
    };
    return (
      <View style={[styles.gatewayLogoFallback, { backgroundColor: colorMap[gateway.id] || '#111' }]}>
        <Text style={styles.gatewayLogoFallbackText}>{short}</Text>
      </View>
    );
  };

  const handleAddCombo = (combo) => {
    const existingIndex = selectedCombos.findIndex(c => c.id === combo.id);
    if (existingIndex >= 0) {
      const updated = [...selectedCombos];
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: (updated[existingIndex].quantity || 1) + 1
      };
      setSelectedCombos(updated);
    } else {
      setSelectedCombos([...selectedCombos, { ...combo, quantity: 1 }]);
    }
  };

  const handleRemoveCombo = (index) => {
    const updated = [...selectedCombos];
    if (updated[index].quantity > 1) {
      updated[index] = { ...updated[index], quantity: updated[index].quantity - 1 };
      setSelectedCombos(updated);
    } else {
      setSelectedCombos(updated.filter((_, i) => i !== index));
    }
  };

  const formatMoney = (value) => {
    const n = Number(value || 0);
    // Format với dấu chấm phân cách hàng nghìn, không có số thập phân
    return n.toLocaleString('vi-VN', { 
      maximumFractionDigits: 0,
      minimumFractionDigits: 0
    }).replace(/,/g, '.') + 'đ';
  };

  // Tính membership level và discount percentage dựa trên points
  const getMembershipDiscount = () => {
    if (!user) return { level: 'bronze', percentage: 0, levelName: 'Bronze' };
    
    const points = user.points || 0;
    const membershipLevel = user.membership_level || '';
    
    // Ưu tiên dùng membership_level từ backend, nếu không có thì tính từ points
    let level = membershipLevel.toLowerCase().trim();
    if (!level) {
      // Tính lại dựa trên points nếu không có membership_level
      // Logic: 1 vé = 10 points
      // Diamond: >= 100 vé (>= 1000 points)
      // Gold: >= 50 vé (>= 500 points)
      // Silver: >= 20 vé (>= 200 points)
      // Bronze: < 20 vé (< 200 points)
      if (points >= 1000) {
        level = 'diamond';
      } else if (points >= 500) {
        level = 'gold';
      } else if (points >= 200) {
        level = 'silver';
      } else {
        level = 'bronze';
      }
    }

    let percentage = 0;
    let levelName = '';
    
    switch (level) {
      case 'diamond':
        percentage = 20;
        levelName = 'Diamond';
        break;
      case 'gold':
        percentage = 10;
        levelName = 'Gold';
        break;
      case 'silver':
        percentage = 5;
        levelName = 'Silver';
        break;
      default:
        percentage = 0;
        levelName = 'Bronze';
    }

    return { level, percentage, levelName };
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      // Nếu là ISO string, parse nó
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        // Nếu không parse được, thử format trực tiếp từ string YYYY-MM-DD
        const parts = dateString.split('T')[0].split('-');
        if (parts.length === 3) {
          return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return dateString;
      }
      // Format: DD/MM/YYYY
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    } catch (error) {
      // Nếu có lỗi, thử format từ string YYYY-MM-DD
      const parts = dateString.split('T')[0].split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      return dateString;
    }
  };

  const getFoodIcon = (name) => {
    if (name?.toLowerCase().includes('bắp')) return '🍿';
    if (name?.toLowerCase().includes('coca') || name?.toLowerCase().includes('nước')) return '🥤';
    return '🍿';
  };

  const renderSeat = (rowLabel, colNum) => {
    const seatCode = `${rowLabel}${colNum}`;
    const seat = getSeatByCode(seatCode);
    const isSelected = selectedSeats.includes(seatCode);
    const isUnavailable = seat ? !seat.is_available : true;

    return (
      <TouchableOpacity
        key={seatCode}
        style={[
          styles.seat,
          {
            width: seatSize,
            height: seatSize,
          },
          isSelected && styles.seatSelected,
          isUnavailable && styles.seatUnavailable,
        ]}
        onPress={() => toggleSeat(seatCode)}
        disabled={isUnavailable}
      >
        <Text
          style={[
            styles.seatText,
            isSelected && styles.seatTextSelected,
            isUnavailable && styles.seatTextUnavailable,
          ]}
        >
          {isUnavailable ? 'X' : colNum}
        </Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B6B" />
        <Text style={styles.loadingText}>Đang tải sơ đồ ghế...</Text>
      </View>
    );
  }

  const totalPrice = selectedSeats.length * (showtime.price || 85000);
  const seatPrice = showtime.price || 85000;

  return (
    <>
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Header với thông tin phim */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🎬 Đặt vé – {movie.title}</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
      </View>

      {/* Thông tin suất chiếu */}
      <View style={styles.movieInfo}>
        <Text style={styles.movieTitle}>{movie.title}</Text>
        <Text style={styles.showtimeInfo}>
          Ngày: {formatDate(showtime.show_date)} - Giờ: {showtime.show_time}
        </Text>
        <Text style={styles.showtimeInfo}>
          Phòng {showtime.room_number} - {showtime.cinema_name}
        </Text>
        <Text style={styles.showtimeInfo}>
          Giá vé: {formatMoney(seatPrice)}
        </Text>
      </View>

      {/* Màn hình */}
      <View style={styles.screenContainer}>
        <Text style={styles.screenText}>MÀN HÌNH</Text>
        <View style={styles.screenBar} />
      </View>

      {/* Sơ đồ ghế theo hàng/cột */}
      <View style={styles.seatsContainer}>
        <Text style={styles.sectionTitle}>Chọn ghế</Text>
        {rows.length > 0 && cols.length > 0 ? (
          <ScrollView
            ref={zoomScrollViewRef}
            style={styles.zoomContainer}
            contentContainerStyle={styles.zoomContentContainer}
            minimumZoomScale={1}
            maximumZoomScale={3}
            zoomScale={1}
            showsHorizontalScrollIndicator={true}
            showsVerticalScrollIndicator={true}
            bouncesZoom={true}
            scrollEventThrottle={16}
          >
            <View style={styles.seatsLayout}>
            {rows.map((rowLabel) => (
              <View key={rowLabel} style={styles.seatRow}>
                <Text style={styles.rowLabel}>{rowLabel}</Text>
                <View style={styles.seatsInRow}>
                  {cols.map((colNum) => renderSeat(rowLabel, colNum))}
                </View>
              </View>
            ))}
            </View>
          </ScrollView>
        ) : (
          <View style={styles.seatsGrid}>
            {seats.map((seat) => {
              const isSelected = selectedSeats.includes(seat.seat_code);
              const isUnavailable = !seat.is_available;
              return (
                <TouchableOpacity
                  key={seat.seat_code}
                  style={[
                    styles.seat,
                    isSelected && styles.seatSelected,
                    isUnavailable && styles.seatUnavailable,
                  ]}
                  onPress={() => toggleSeat(seat.seat_code)}
                  disabled={isUnavailable}
                  >
                    <Text
                      style={[
                        styles.seatText,
                        isSelected && styles.seatTextSelected,
                        isUnavailable && styles.seatTextUnavailable,
                      ]}
                    >
                      {isUnavailable ? 'X' : seat.seat_code}
                    </Text>
                  </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Chú thích */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSeat, styles.seatAvailable]} />
          <Text style={styles.legendText}>Trống</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSeat, styles.seatSelected]} />
          <Text style={styles.legendText}>Đã chọn</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSeat, styles.seatUnavailable]}>
            <Text style={styles.legendSeatText}>X</Text>
          </View>
          <Text style={styles.legendText}>Đã bán</Text>
        </View>
      </View>

      {/* Chọn combo/đồ ăn */}
      {selectedSeats.length > 0 && (
        <View style={styles.combosSection}>
          <Text style={styles.sectionTitle}>Chọn đồ ăn & đồ uống</Text>
          
          {loadingCombos ? (
            <View style={styles.loadingCombos}>
              <ActivityIndicator size="small" color="#111" />
              <Text style={styles.loadingCombosText}>Đang tải...</Text>
            </View>
          ) : combos.length > 0 ? (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.combosScrollContainer}
            >
              {combos.map((combo) => {
                const existingCombo = selectedCombos.find(c => c.id === combo.id);
                const quantity = existingCombo?.quantity || 0;
                
                return (
                  <View key={combo.id} style={styles.comboCard}>
                    <Text style={styles.comboIcon}>{getFoodIcon(combo.name)}</Text>
                    <Text style={styles.comboName} numberOfLines={2}>{combo.name}</Text>
                    <Text style={styles.comboDescription} numberOfLines={1}>
                      {combo.items || combo.description || ''}
                    </Text>
                    <Text style={styles.comboPrice}>{formatMoney(combo.price)}</Text>
                    
                    {quantity > 0 ? (
                      <View style={styles.comboQuantityControl}>
                        <TouchableOpacity
                          style={styles.quantityButton}
                          onPress={() => {
                            const index = selectedCombos.findIndex(c => c.id === combo.id);
                            handleRemoveCombo(index);
                          }}
                        >
                          <Text style={styles.quantityButtonText}>−</Text>
                        </TouchableOpacity>
                        <Text style={styles.quantityText}>{quantity}</Text>
                        <TouchableOpacity
                          style={styles.quantityButton}
                          onPress={() => handleAddCombo(combo)}
                        >
                          <Text style={styles.quantityButtonText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.addComboButton}
                        onPress={() => handleAddCombo(combo)}
                      >
                        <Text style={styles.addComboButtonText}>Thêm</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <View style={styles.noCombos}>
              <Text style={styles.noCombosText}>Không có đồ ăn/đồ uống</Text>
            </View>
          )}

          {/* Danh sách combo đã chọn */}
          {selectedCombos.length > 0 && (
            <View style={styles.selectedCombosList}>
              <Text style={styles.selectedCombosTitle}>Đã chọn:</Text>
              {selectedCombos.map((combo, index) => (
                <View key={`${combo.id}-${index}`} style={styles.selectedComboItem}>
                  <Text style={styles.selectedComboName}>
                    {combo.name} × {combo.quantity || 1}
                  </Text>
                  <Text style={styles.selectedComboPrice}>
                    {formatMoney(Number(combo.price || 0) * Number(combo.quantity || 1))}
                  </Text>
                  <TouchableOpacity
                    style={styles.removeComboButton}
                    onPress={() => handleRemoveCombo(index)}
                  >
                    <Text style={styles.removeComboButtonText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Tổng hợp thông tin */}
      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>Thông tin đặt vé</Text>
        
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Ghế đã chọn:</Text>
          <Text style={styles.summaryValue}>
            {selectedSeats.length > 0 ? selectedSeats.sort().join(', ') : 'Chưa chọn'}
          </Text>
        </View>

        {selectedSeats.length > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Giá vé ({selectedSeats.length} ghế):</Text>
            <Text style={styles.summaryValue}>
              {formatMoney(selectedSeats.length * (showtime.price || 85000))}
            </Text>
          </View>
        )}

        {selectedCombos.length > 0 && (
          <>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Đồ ăn/đồ uống:</Text>
              <Text style={styles.summaryValue}>
                {formatMoney(selectedCombos.reduce((sum, combo) => sum + (Number(combo.price || 0) * Number(combo.quantity || 1)), 0))}
              </Text>
            </View>
            {selectedCombos.map((combo, index) => (
              <View key={index} style={styles.summarySubRow}>
                <Text style={styles.summarySubLabel}>
                  • {combo.name} × {combo.quantity || 1}
                </Text>
                <Text style={styles.summarySubValue}>
                  {formatMoney(Number(combo.price || 0) * Number(combo.quantity || 1))}
                </Text>
              </View>
            ))}
          </>
        )}

        {/* Hiển thị discount theo hạng thành viên */}
        {(() => {
          const membershipDiscount = getMembershipDiscount();
          const subtotal = (selectedSeats.length * (showtime.price || 85000)) + 
            selectedCombos.reduce((sum, combo) => sum + (Number(combo.price || 0) * Number(combo.quantity || 1)), 0);
          const discountAmount = Math.floor((subtotal * membershipDiscount.percentage) / 100);
          
          if (membershipDiscount.percentage > 0 && subtotal > 0) {
            return (
              <>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Giảm giá ({membershipDiscount.levelName} -{membershipDiscount.percentage}%):</Text>
                  <Text style={[styles.summaryValue, styles.discountValue]}>
                    -{formatMoney(discountAmount)}
                  </Text>
                </View>
                <View style={[styles.summaryRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Tổng tiền:</Text>
                  <Text style={styles.totalValue}>
                    {formatMoney(subtotal - discountAmount)}
                  </Text>
                </View>
              </>
            );
          } else {
            return (
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Tổng tiền:</Text>
                <Text style={styles.totalValue}>
                  {formatMoney(subtotal)}
                </Text>
              </View>
            );
          }
        })()}
      </View>

      {/* Nút đặt vé */}
      <TouchableOpacity
        style={[
          styles.bookButton, 
          (booking || paymentProcessing || selectedSeats.length === 0) && styles.bookButtonDisabled
        ]}
        onPress={handleBookingPress}
        disabled={booking || paymentProcessing || selectedSeats.length === 0}
      >
        {booking || paymentProcessing ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.bookButtonText}>
            {selectedSeats.length === 0 ? 'Vui lòng chọn ghế' : 'Đặt vé ngay'}
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>

    <Modal
      visible={paymentModalVisible}
      transparent
      animationType="slide"
      onRequestClose={() => setPaymentModalVisible(false)}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.modalTitle}>Thanh toán</Text>
            <Text style={styles.modalSubtitle}>Chọn phương thức thử (không trừ tiền thật)</Text>

            <View style={styles.qrSection}>
              <Text style={styles.qrLabel}>Quét/nhấn QR</Text>
              <TouchableOpacity
                style={styles.qrBox}
                activeOpacity={0.85}
                onPress={() => {
                  setSelectedGateway('qr');
                  setShowQr(true);
                }}
                disabled={paymentProcessing || booking}
              >
                <Image
                  source={require('../../assets/qr-sandbox.png')}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
                <Text style={styles.qrHint}>Nhấn vào QR để xác nhận thanh toán</Text>
                <Text style={styles.qrAmountText}>
                  {formatMoney(pendingBooking?.totalAmount || 0)}
                </Text>
              </TouchableOpacity>
              {!!ticketLink && (
                <TouchableOpacity
                  style={styles.ticketLinkWrap}
                  onPress={() => navigation.navigate('Tickets')}
                >
                  <Text style={styles.ticketLinkLabel}>Link vé:</Text>
                  <Text style={styles.ticketLink} numberOfLines={1}>{ticketLink}</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.gatewayList}>
              {SANDBOX_GATEWAYS.map((gateway) => (
                <TouchableOpacity
                  key={gateway.id}
                  style={[
                    styles.gatewayItem,
                    selectedGateway === gateway.id && styles.gatewayItemActive
                  ]}
                  onPress={() => setSelectedGateway(gateway.id)}
                  disabled={paymentProcessing || booking}
                  activeOpacity={0.85}
                >
                  <View style={styles.gatewayInfo}>
                    <View style={styles.gatewayLogoWrap}>
                      {renderGatewayLogo(gateway)}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.gatewayName}>{gateway.name}</Text>
                      <Text style={styles.gatewayDesc}>{gateway.desc}</Text>
                    </View>
                  </View>
                  <View style={styles.gatewayTag}>
                  <Text style={styles.gatewayTagText}>
                    {gateway.id === 'vnpay' ? 'VNPay' : gateway.id === 'momo' ? 'MoMo' : gateway.id === 'zalopay' ? 'ZaloPay' : 'QR'}
                  </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondary}
                onPress={() => setPaymentModalVisible(false)}
                disabled={paymentProcessing}
              >
                <Text style={styles.modalSecondaryText}>Đóng</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalPrimary,
                  (paymentProcessing || booking) && styles.modalPrimaryDisabled
                ]}
                onPress={() => {
                  if (selectedGateway === 'qr') {
                    setShowQr(true);
                    return;
                  }
                  confirmSandboxPayment();
                }}
                disabled={paymentProcessing || booking}
                activeOpacity={0.9}
              >
                {paymentProcessing || booking ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalPrimaryText}>Thanh toán</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>

    <Modal
      visible={showQr}
      transparent
      animationType="fade"
      onRequestClose={() => setShowQr(false)}
    >
      <View style={styles.qrPreviewBackdrop}>
        <View style={styles.qrPreviewCard}>
          <Text style={styles.qrPreviewTitle}>Quét QR thanh toán</Text>
          <Text style={styles.qrPreviewSubtitle}>Không trừ tiền thật - nhấn vào QR để xác nhận</Text>
          <Image
            source={require('../../assets/qr-sandbox.png')}
            style={styles.qrPreviewImage}
            resizeMode="contain"
          />
          <Text style={styles.qrPreviewAmount}>{formatMoney(pendingBooking?.totalAmount || 0)}</Text>
          <View style={styles.qrPreviewActions}>
            <TouchableOpacity
              style={styles.qrPreviewCancel}
              onPress={() => setShowQr(false)}
              disabled={paymentProcessing}
            >
              <Text style={styles.qrPreviewCancelText}>Đóng</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.qrPreviewConfirm, paymentProcessing && styles.modalPrimaryDisabled]}
              onPress={confirmSandboxPayment}
              disabled={paymentProcessing}
            >
              {paymentProcessing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.qrPreviewConfirmText}>Đã quét / Xác nhận</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  contentContainer: {
    paddingBottom: 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 16,
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111',
    flex: 1,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: '#111',
    fontSize: 16,
    fontWeight: '600',
  },
  movieInfo: {
    backgroundColor: '#fff',
    padding: 20,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  movieTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 12,
  },
  showtimeInfo: {
    fontSize: 15,
    color: '#374151',
    marginBottom: 8,
  },
  screenContainer: {
    alignItems: 'center',
    marginVertical: 24,
    paddingHorizontal: 20,
  },
  screenText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  screenBar: {
    width: '80%',
    height: 12,
    backgroundColor: '#e5e7eb',
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  seatsContainer: {
    backgroundColor: '#fff',
    padding: 12,
    marginTop: 8,
    borderRadius: 12,
    marginHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 20,
  },
  zoomContainer: {
    width: '100%',
    maxHeight: 500,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  zoomContentContainer: {
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    padding: 8,
  },
  seatsLayout: {
    alignItems: 'flex-start',
    minWidth: width - 100,
  },
  seatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    minWidth: width - 100,
    paddingHorizontal: 4,
    minHeight: 24,
  },
  rowLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    width: 20,
    textAlign: 'center',
    marginRight: 6,
  },
  seatsInRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingRight: 4,
  },
  seatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 6,
  },
  seat: {
    width: 28, // Sẽ được override bởi dynamic style
    height: 28, // Sẽ được override bởi dynamic style
    borderRadius: 6,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
    marginVertical: 2,
    flexShrink: 0,
  },
  seatAvailable: {
    backgroundColor: '#fff',
    borderColor: '#e5e7eb',
  },
  seatSelected: {
    backgroundColor: '#111',
    borderColor: '#111',
  },
  seatUnavailable: {
    backgroundColor: '#f3f4f6',
    borderColor: '#d1d5db',
    opacity: 0.6,
  },
  seatText: {
    color: '#374151',
    fontSize: 10,
    fontWeight: '600',
  },
  seatTextSelected: {
    color: '#fff',
  },
  seatTextUnavailable: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '700',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 20,
    gap: 20,
    paddingHorizontal: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendSeat: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  legendSeatText: {
    color: '#9ca3af',
    fontSize: 10,
    fontWeight: '700',
  },
  legendText: {
    color: '#6b7280',
    fontSize: 13,
    fontWeight: '500',
  },
  summary: {
    backgroundColor: '#fff',
    padding: 20,
    marginHorizontal: 16,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: '#111',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  discountValue: {
    color: '#059669',
  },
  totalRow: {
    borderTopWidth: 2,
    borderTopColor: '#e5e7eb',
    borderBottomWidth: 0,
    marginTop: 8,
    paddingTop: 12,
  },
  totalLabel: {
    fontSize: 18,
    color: '#111',
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 20,
    color: '#059669',
    fontWeight: '700',
  },
  bookButton: {
    backgroundColor: '#111',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  bookButtonDisabled: {
    backgroundColor: '#9ca3af',
    opacity: 0.6,
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // Payment modal (sandbox)
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  modalContent: {
    paddingBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  modalAmount: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
  },
  modalAmountLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  modalAmountValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#059669',
  },
  qrSection: {
    marginBottom: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
  },
  qrLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111',
    marginBottom: 10,
  },
  qrBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#111',
    backgroundColor: '#fff',
  },
  qrImage: {
    width: 180,
    height: 180,
    borderRadius: 12,
  },
  qrHint: {
    marginTop: 10,
    fontSize: 13,
    color: '#374151',
    textAlign: 'center',
  },
  qrAmountText: {
    marginTop: 6,
    fontSize: 16,
    fontWeight: '800',
    color: '#059669',
    textAlign: 'center',
  },
  ticketLinkWrap: {
    marginTop: 10,
  },
  ticketLinkLabel: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 4,
  },
  ticketLink: {
    fontSize: 13,
    color: '#2563eb',
    fontWeight: '700',
  },
  gatewayList: {
    marginBottom: 12,
  },
  gatewayItem: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  gatewayItemActive: {
    borderColor: '#111',
    backgroundColor: '#f3f4f6',
  },
  gatewayInfo: {
    flex: 1,
    paddingRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  gatewayName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111',
  },
  gatewayDesc: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
  },
  gatewayTag: {
    backgroundColor: '#111',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  gatewayTagText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  gatewayLogoWrap: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gatewayLogo: {
    width: 34,
    height: 34,
  },
  gatewayLogoFallback: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gatewayLogoFallbackText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
  },
  modalSecondary: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginRight: 8,
  },
  modalSecondaryText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '700',
  },
  modalPrimary: {
    backgroundColor: '#111',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
  },
  modalPrimaryDisabled: {
    opacity: 0.6,
  },
  modalPrimaryText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  qrPreviewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  qrPreviewCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  qrPreviewTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111',
    marginBottom: 6,
  },
  qrPreviewSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
    textAlign: 'center',
  },
  qrPreviewImage: {
    width: 220,
    height: 220,
    marginBottom: 12,
  },
  qrPreviewAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#059669',
    marginBottom: 14,
  },
  qrPreviewActions: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    gap: 10,
  },
  qrPreviewCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  qrPreviewCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
  },
  qrPreviewConfirm: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#111',
    alignItems: 'center',
  },
  qrPreviewConfirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  // Combos Section
  combosSection: {
    backgroundColor: '#fff',
    padding: 20,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 12,
  },
  loadingCombos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 8,
  },
  loadingCombosText: {
    color: '#666',
    fontSize: 14,
  },
  combosScrollContainer: {
    gap: 12,
    paddingRight: 20,
  },
  comboCard: {
    width: 140,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  comboIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  comboName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111',
    marginBottom: 4,
    textAlign: 'center',
    minHeight: 36,
  },
  comboDescription: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 8,
    textAlign: 'center',
  },
  comboPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
    marginBottom: 12,
  },
  addComboButton: {
    backgroundColor: '#111',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  addComboButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  comboQuantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    justifyContent: 'center',
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#111',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    minWidth: 24,
    textAlign: 'center',
  },
  selectedCombosList: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  selectedCombosTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    marginBottom: 12,
  },
  selectedComboItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedComboName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
  },
  selectedComboPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#059669',
    marginRight: 8,
  },
  removeComboButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeComboButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  noCombos: {
    padding: 20,
    alignItems: 'center',
  },
  noCombosText: {
    color: '#64748b',
    fontSize: 14,
  },
  summarySubRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    paddingLeft: 16,
  },
  summarySubLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  summarySubValue: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
});

export default BookingScreen;


