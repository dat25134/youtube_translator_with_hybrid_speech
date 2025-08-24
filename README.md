# 🎥 YouTube Translator

Ứng dụng dịch YouTube real-time sang tiếng Việt với hỗ trợ đa ngôn ngữ và nhận diện giọng nói thông minh.

## ✨ Tính năng chính

- **🔄 Hybrid Mode**: Kết hợp Web Speech real-time + Whisper xác nhận
- **🤖 Whisper API**: Độ chính xác cao nhất (95%+)
- **🌐 Web Speech API**: Miễn phí, hoạt động real-time
- **🌍 Đa ngôn ngữ**: Hỗ trợ 16+ ngôn ngữ khác nhau
- **🔍 Tự động phát hiện**: Tự nhận biết ngôn ngữ đang nói
- **📱 Responsive**: Giao diện thân thiện với mọi thiết bị

## 🚀 Cài đặt

```bash
# Clone repository
git clone <your-repo-url>
cd tranlate_youtube

# Cài đặt dependencies
npm install

# Chạy ứng dụng
npm run dev
```

## 🎯 Cách sử dụng

1. **Nhập URL YouTube** vào ô nhập liệu
2. **Chọn ngôn ngữ nguồn** (hoặc để "Tự động phát hiện")
3. **Chọn phương pháp nhận diện** giọng nói
4. **Nhấn "Tải Video"** để tải video
5. **Bắt đầu nghe** để kích hoạt nhận diện giọng nói
6. **Phát video** và nói bằng ngôn ngữ đã chọn
7. **Bản dịch tiếng Việt** sẽ xuất hiện tự động

## 🔧 Cấu hình

### Whisper API
Để sử dụng Whisper API, thay `YOUR_OPENAI_API_KEY` trong `src/App.jsx`:

```javascript
'Authorization': `Bearer YOUR_OPENAI_API_KEY`
```

### Ngôn ngữ hỗ trợ
- 🇺🇸 Tiếng Anh (Mỹ/Anh)
- 🇯🇵 Tiếng Nhật
- 🇰🇷 Tiếng Hàn
- 🇨🇳 Tiếng Trung
- 🇹🇭 Tiếng Thái
- 🇸🇦 Tiếng Ả Rập
- 🇮🇳 Tiếng Hindi
- 🇷🇺 Tiếng Nga
- 🇫🇷 Tiếng Pháp
- 🇩🇪 Tiếng Đức
- 🇪🇸 Tiếng Tây Ban Nha
- 🇮🇹 Tiếng Ý
- 🇧🇷 Tiếng Bồ Đào Nha
- 🇻🇳 Tiếng Việt

## 🛠️ Công nghệ sử dụng

- **Frontend**: React 18 + Vite
- **Speech Recognition**: Web Speech API + OpenAI Whisper
- **Translation**: Google Translate API
- **Video Player**: React Player
- **Audio Recording**: RecordRTC
- **Styling**: CSS3 + Responsive Design

## 📁 Cấu trúc dự án

```
tranlate_youtube/
├── src/
│   ├── App.jsx          # Component chính
│   ├── App.css          # Styles cho App
│   ├── index.css        # Global styles
│   └── main.jsx         # Entry point
├── public/               # Static files
├── package.json          # Dependencies
├── vite.config.js        # Vite configuration
└── README.md            # Documentation
```

## ⚠️ Lưu ý quan trọng

- **Whisper API**: Cần API key từ OpenAI (có phí)
- **Web Speech API**: Miễn phí nhưng độ chính xác thấp hơn
- **Browser Support**: Cần trình duyệt hỗ trợ Web Speech API
- **Microphone Permission**: Cần cho phép quyền truy cập microphone

## 🔄 Chế độ hoạt động

### 1. **Hybrid Mode** (Khuyến nghị)
- ✅ Real-time với Web Speech API
- ✅ Độ chính xác cao với Whisper xác nhận
- ✅ Tiết kiệm chi phí

### 2. **Whisper API**
- ❌ Không real-time
- ✅ Độ chính xác cao nhất
- ❌ Có phí

### 3. **Web Speech API**
- ✅ Real-time
- ❌ Độ chính xác thấp hơn
- ✅ Miễn phí

## 📝 License

MIT License - Xem file [LICENSE](LICENSE) để biết thêm chi tiết.

## 🤝 Đóng góp

Mọi đóng góp đều được chào đón! Hãy tạo issue hoặc pull request.

---

**Lưu ý**: Ứng dụng này sử dụng các API bên ngoài. Hãy đảm bảo tuân thủ điều khoản sử dụng của các dịch vụ này.
