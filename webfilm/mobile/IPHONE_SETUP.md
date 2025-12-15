# Hướng dẫn chạy trên iPhone với Expo Go

## ⚠️ VẤN ĐỀ QUAN TRỌNG: localhost không hoạt động trên iPhone!

Khi chạy trên iPhone thật với Expo Go, **localhost** không hoạt động vì iPhone không thể truy cập localhost của máy tính.

## Giải pháp: Dùng IP của máy tính

### Bước 1: Tìm IP của máy tính

**Windows:**
```bash
ipconfig
```
Tìm dòng "IPv4 Address", ví dụ: `192.168.1.100`

**Mac/Linux:**
```bash
ifconfig | grep "inet "
```
Hoặc:
```bash
ip addr | grep "inet "
```

### Bước 2: Cập nhật app.json

Mở `webfilm/mobile/app.json` và thay đổi:

```json
{
  "expo": {
    "extra": {
      "apiUrl": "http://192.168.1.100:5000/api"
    }
  }
}
```

**Thay `192.168.1.100` bằng IP thực của máy tính bạn!**

### Bước 3: Đảm bảo cùng mạng WiFi

- iPhone và máy tính **PHẢI** cùng kết nối một WiFi
- Tắt VPN nếu đang bật
- Tắt hotspot trên iPhone nếu đang bật

### Bước 4: Kiểm tra Backend có thể truy cập từ iPhone

1. Trên iPhone, mở Safari
2. Truy cập: `http://[IP_MÁY_TÍNH]:5000/api/movies`
   - Ví dụ: `http://192.168.1.100:5000/api/movies`
3. Nếu thấy JSON data → Backend OK ✅
4. Nếu không thấy → Kiểm tra firewall

### Bước 5: Cho phép qua Firewall

**Windows:**
1. Mở Windows Defender Firewall
2. Cho phép Node.js qua firewall
3. Hoặc tạm thời tắt firewall để test

**Mac:**
1. System Preferences → Security & Privacy → Firewall
2. Cho phép Node.js qua firewall

### Bước 6: Khởi động Expo với Tunnel (Khuyến nghị)

```bash
cd webfilm/mobile
npx expo start --tunnel
```

**Tunnel mode:**
- ✅ Hoạt động ngay cả khi không cùng WiFi
- ✅ Không cần cấu hình firewall
- ✅ Dễ dàng hơn cho iPhone

### Bước 7: Quét QR Code

1. Mở Expo Go app trên iPhone
2. Quét QR code từ terminal hoặc Dev Tools
3. App sẽ load

## Các lỗi thường gặp và cách sửa

### Lỗi: "Network request failed"

**Nguyên nhân:** API URL không đúng hoặc không thể truy cập backend

**Giải pháp:**
1. Kiểm tra IP trong `app.json` đã đúng chưa
2. Kiểm tra backend đang chạy: `http://localhost:5000`
3. Test từ Safari trên iPhone: `http://[IP]:5000/api/movies`
4. Kiểm tra firewall

### Lỗi: "Unable to connect to Expo"

**Nguyên nhân:** iPhone không thể kết nối đến Metro bundler

**Giải pháp:**
1. Dùng tunnel mode: `npx expo start --tunnel`
2. Hoặc đảm bảo cùng WiFi
3. Kiểm tra firewall

### Lỗi: "CORS error"

**Nguyên nhân:** Backend chưa cho phép requests từ iPhone

**Giải pháp:**
- Backend đã được cấu hình để cho phép mọi IP local network
- Nếu vẫn lỗi, kiểm tra lại CORS trong `server.js`

### Lỗi: "App crashed" hoặc màn hình trắng

**Nguyên nhân:** Lỗi JavaScript hoặc thiếu dependencies

**Giải pháp:**
1. Xem logs trong Expo Go app (shake device → "Show Dev Menu" → "Debug")
2. Xem terminal có lỗi gì không
3. Thử xóa cache: `npx expo start --clear`

## Checklist trước khi chạy trên iPhone

- [ ] Đã tìm IP của máy tính
- [ ] Đã cập nhật `app.json` với IP đúng
- [ ] iPhone và máy tính cùng WiFi
- [ ] Backend đang chạy trên `http://localhost:5000`
- [ ] Có thể truy cập backend từ Safari trên iPhone
- [ ] Firewall đã cho phép Node.js
- [ ] Expo Go app đã được cài đặt trên iPhone
- [ ] Đã khởi động Expo với `npx expo start --tunnel` (khuyến nghị)

## Cách test nhanh

1. **Test Backend từ iPhone:**
   ```
   Safari → http://[IP]:5000/api/movies
   ```
   Phải thấy JSON data

2. **Test Expo connection:**
   ```
   Expo Go → Quét QR code
   ```
   App phải load được

3. **Test API từ app:**
   - Mở app trong Expo Go
   - Xem console logs
   - Kiểm tra có request đến API không

## Nếu vẫn không được

1. **Dùng Tunnel Mode:**
   ```bash
   npx expo start --tunnel
   ```
   Đây là cách đáng tin cậy nhất!

2. **Kiểm tra logs:**
   - Terminal của Expo
   - Console trong Expo Go (shake device)
   - Network tab trong Dev Tools

3. **Restart tất cả:**
   - Dừng Expo (Ctrl+C)
   - Dừng Backend (Ctrl+C)
   - Khởi động lại cả hai

## Lưu ý quan trọng

- ⚠️ **KHÔNG BAO GIỜ** dùng `localhost` trên thiết bị thật
- ✅ **LUÔN** dùng IP của máy tính
- ✅ **HOẶC** dùng tunnel mode (`--tunnel`)
- ✅ Đảm bảo cùng WiFi (trừ khi dùng tunnel)



