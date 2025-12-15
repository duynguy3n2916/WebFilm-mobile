# WebFilm Mobile App

Ứng dụng mobile React Native cho hệ thống đặt vé phim WebFilm, sử dụng chung backend với phiên bản web.

## Công nghệ sử dụng

- **React Native** với **Expo**
- **React Navigation** cho điều hướng
- **Axios** cho API calls
- **AsyncStorage** cho lưu trữ local
- **Context API** cho state management

## Cài đặt

### Yêu cầu

- Node.js >= 14.0.0
- npm hoặc yarn
- Expo CLI (sẽ được cài đặt tự động)

### Các bước cài đặt

1. **Cài đặt dependencies:**

```bash
cd webfilm/mobile
npm install
```

2. **Cấu hình API URL:**

Mở file `app.json` và cập nhật `extra.apiUrl` với địa chỉ backend của bạn:

```json
{
  "extra": {
    "apiUrl": "http://localhost:5000/api"
  }
}
```

Hoặc sử dụng file `config.env` để cấu hình.

**Cấu hình API URL:**

- **Thiết bị thật:** Thay `localhost` bằng IP máy tính (ví dụ: `http://192.168.1.100:5000/api`)
- **Android Emulator:** Dùng `http://10.0.2.2:5000/api` hoặc IP máy tính
- **iOS Simulator:** Có thể dùng `http://localhost:5000/api` hoặc IP máy tính

3. **Khởi động ứng dụng:**

```bash
npm start
```

Sau đó:
- Nhấn `w` để mở trên **Web browser** 🌐
- Nhấn `a` để mở trên Android emulator
- Nhấn `i` để mở trên iOS simulator
- Quét QR code bằng Expo Go app trên điện thoại thật

### Các cách chạy ứng dụng:

#### Cách 1: Chạy trên thiết bị thật (Khuyến nghị - Không cần giả lập)

1. **Cài đặt Expo Go trên điện thoại:**
   - Android: [Tải từ Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - iOS: [Tải từ App Store](https://apps.apple.com/app/expo-go/id982107779)

2. **Cấu hình API URL cho thiết bị thật:**
   - Tìm IP của máy tính:
     - Windows: Mở CMD và chạy `ipconfig`, tìm "IPv4 Address"
     - Mac/Linux: Chạy `ifconfig` hoặc `ip addr`
   - Cập nhật `app.json`:
     ```json
     "extra": {
       "apiUrl": "http://192.168.1.XXX:5000/api"
     }
     ```
   - **Quan trọng:** Đảm bảo điện thoại và máy tính cùng mạng WiFi

3. **Quét QR code:**
   - Mở Expo Go app trên điện thoại
   - Quét QR code hiển thị trong terminal
   - App sẽ tự động load

#### Cách 2: Chạy trên Android Emulator (Đã có Android Studio)

1. **Khởi động Android Emulator:**
   - Mở Android Studio
   - Vào **Tools → Device Manager** (hoặc **AVD Manager**)
   - Chọn một emulator và nhấn **Start** (▶️)
   - Đợi emulator khởi động hoàn toàn

2. **Cấu hình API URL cho Android Emulator:**
   
   Cập nhật `app.json` với một trong các cách sau:
   
   **Cách A:** Dùng IP đặc biệt của Android emulator
   ```json
   "extra": {
     "apiUrl": "http://10.0.2.2:5000/api"
   }
   ```
   (`10.0.2.2` là IP đặc biệt của Android emulator để trỏ về `localhost` của máy host)
   
   **Cách B:** Dùng IP thực của máy tính
   ```json
   "extra": {
     "apiUrl": "http://192.168.1.XXX:5000/api"
   }
   ```
   (Thay XXX bằng IP thực của máy tính)

3. **Khởi động Expo:**
   ```bash
   npm start
   ```

4. **Chạy trên emulator:**
   - Nhấn `a` trong terminal khi Expo đã khởi động
   - Hoặc nhấn `Shift + A` để chọn emulator cụ thể
   - App sẽ tự động mở trên emulator

**Lưu ý:** 
- Đảm bảo emulator đã khởi động trước khi nhấn `a`
- Nếu có nhiều emulator, Expo sẽ hỏi bạn chọn
- Backend phải đang chạy trên máy tính

#### Cách 3: Chạy trên Web Browser 🌐

1. **Chạy lệnh:**
   ```bash
   npm run web
   ```
   Hoặc sau khi chạy `npm start`, nhấn `w` trong terminal

2. **Tự động mở trình duyệt:**
   - App sẽ tự động mở tại `http://localhost:8081`
   - Hoặc mở trình duyệt và truy cập URL hiển thị trong terminal

3. **Cấu hình API URL:**
   - Dùng `http://localhost:5000/api` trong `app.json` (đã được cấu hình sẵn)
   - Đảm bảo backend đang chạy trên `http://localhost:5000`

**Ưu điểm:**
- ✅ Không cần thiết bị hoặc emulator
- ✅ Debug dễ dàng với Chrome DevTools
- ✅ Hot reload nhanh
- ✅ Test responsive design dễ dàng

**Lưu ý:** Một số tính năng native (như camera) có thể không hoạt động trên web.

Xem thêm: [WEB_GUIDE.md](./WEB_GUIDE.md)

#### Cách 4: Chạy trên iOS Simulator (Chỉ trên macOS)

- Nhấn `i` trong terminal (cần Xcode)
- Dùng `http://localhost:5000/api` trong `app.json`

## Cấu trúc dự án

```
mobile/
├── App.js                 # Entry point
├── app.json               # Expo configuration
├── package.json
├── src/
│   ├── context/           # Context providers
│   │   └── AuthContext.js
│   ├── navigation/        # Navigation setup
│   │   ├── AuthNavigator.js
│   │   └── MainNavigator.js
│   ├── screens/           # Các màn hình
│   │   ├── auth/
│   │   │   ├── LoginScreen.js
│   │   │   └── RegisterScreen.js
│   │   ├── HomeScreen.js
│   │   ├── MoviesScreen.js
│   │   ├── MovieDetailScreen.js
│   │   ├── BookingScreen.js
│   │   ├── MyTicketsScreen.js
│   │   └── ProfileScreen.js
│   └── services/          # API services
│       ├── api.js
│       ├── authService.js
│       ├── movieService.js
│       ├── showtimeService.js
│       ├── bookingService.js
│       ├── seatService.js
│       ├── comboService.js
│       └── cartService.js
```

## Tính năng

- ✅ Đăng ký / Đăng nhập
- ✅ Xem danh sách phim (Hot, Đang chiếu, Sắp chiếu)
- ✅ Chi tiết phim
- ✅ Chọn suất chiếu và ghế
- ✅ Đặt vé
- ✅ Xem vé đã đặt
- ✅ Quản lý profile
- ✅ Tích điểm và hạng thành viên

## Kết nối với Backend

Ứng dụng mobile sử dụng chung backend API với phiên bản web. Đảm bảo backend đang chạy trên cổng 5000 (hoặc cấu hình lại trong `app.json`).

### CORS Configuration

Backend đã được cấu hình CORS để cho phép requests từ mobile app. Nếu gặp vấn đề, kiểm tra file `server.js` trong thư mục `backend`.

## Phát triển

### Thêm màn hình mới

1. Tạo file screen trong `src/screens/`
2. Thêm route vào navigation trong `src/navigation/MainNavigator.js` hoặc `AuthNavigator.js`

### Thêm API service mới

1. Tạo file service trong `src/services/`
2. Import và sử dụng `api.js` để gọi API

## Build cho production

### Android

```bash
expo build:android
```

### iOS

```bash
expo build:ios
```

## Troubleshooting

### Lỗi kết nối API

- Kiểm tra backend đang chạy
- Kiểm tra API URL trong `app.json`
- Trên thiết bị thật, đảm bảo dùng IP thay vì `localhost`

### Lỗi dependencies

```bash
rm -rf node_modules
npm install
```

## License

MIT

