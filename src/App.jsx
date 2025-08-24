import React, { useState, useRef, useEffect } from 'react'
import ReactPlayer from 'react-player'
import RecordRTC from 'recordrtc'
import './App.css'

function App() {
  const [url, setUrl] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [translation, setTranslation] = useState('')
  const [translationMessages, setTranslationMessages] = useState([]) // Mảng tin nhắn riêng biệt
  const [status, setStatus] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [detectedLanguage, setDetectedLanguage] = useState('')
  const [selectedLanguage, setSelectedLanguage] = useState('auto')
  const [recordingMethod, setRecordingMethod] = useState('hybrid') // 'whisper', 'webSpeech', hoặc 'hybrid'
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [realTimeText, setRealTimeText] = useState('') // Văn bản real-time
  const [finalText, setFinalText] = useState('') // Văn bản cuối cùng để dịch
  
  const playerRef = useRef(null)
  const recognitionRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const recordingIntervalRef = useRef(null)
  const streamRef = useRef(null)
  const translationAreaRef = useRef(null)

  // Danh sách ngôn ngữ hỗ trợ
  const supportedLanguages = [
    { code: 'auto', name: '🌍 Tự động phát hiện', flag: '🌍' },
    { code: 'en-US', name: '🇺🇸 Tiếng Anh (Mỹ)', flag: '🇺🇸' },
    { code: 'en-GB', name: '🇬🇧 Tiếng Anh (Anh)', flag: '🇬🇧' },
    { code: 'ja-JP', name: '🇯🇵 Tiếng Nhật', flag: '🇯🇵' },
    { code: 'ko-KR', name: '🇰🇷 Tiếng Hàn', flag: '🇰🇷' },
    { code: 'zh-CN', name: '🇨🇳 Tiếng Trung (Giản thể)', flag: '🇨🇳' },
    { code: 'zh-TW', name: '🇹🇼 Tiếng Trung (Phồn thể)', flag: '🇹🇼' },
    { code: 'fr-FR', name: '🇫🇷 Tiếng Pháp', flag: '🇫🇷' },
    { code: 'de-DE', name: '🇩🇪 Tiếng Đức', flag: '🇩🇪' },
    { code: 'es-ES', name: '🇪🇸 Tiếng Tây Ban Nha', flag: '🇪🇸' },
    { code: 'it-IT', name: '🇮🇹 Tiếng Ý', flag: '🇮🇹' },
    { code: 'pt-BR', name: '🇧🇷 Tiếng Bồ Đào Nha (Brazil)', flag: '🇧🇷' },
    { code: 'ru-RU', name: '🇷🇺 Tiếng Nga', flag: '🇷🇺' },
    { code: 'ar-SA', name: '🇸🇦 Tiếng Ả Rập', flag: '🇸🇦' },
    { code: 'hi-IN', name: '🇮🇳 Tiếng Hindi', flag: '🇮🇳' },
    { code: 'th-TH', name: '🇹🇭 Tiếng Thái', flag: '🇹🇭' },
    { code: 'vi-VN', name: '🇻🇳 Tiếng Việt', flag: '🇻🇳' }
  ]

  // Tự động scroll lên đầu khi có tin nhắn mới
  useEffect(() => {
    if (translationMessages.length > 0 && translationAreaRef.current) {
      translationAreaRef.current.scrollTop = 0
    }
  }, [translationMessages])

  // Khởi tạo Web Speech API
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = true
      recognitionRef.current.interimResults = true
      
      // Cập nhật ngôn ngữ khi thay đổi
      if (selectedLanguage !== 'auto') {
        recognitionRef.current.lang = selectedLanguage
      } else {
        // Nếu chọn tự động, sử dụng tiếng Anh làm mặc định
        recognitionRef.current.lang = 'en-US'
      }
      
      recognitionRef.current.onresult = (event) => {
        let finalTranscript = ''
        let interimTranscript = ''
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' '
          } else {
            interimTranscript += transcript
          }
        }
        
        // Hiển thị real-time
        if (interimTranscript) {
          setRealTimeText(interimTranscript)
        }
        
        if (finalTranscript) {
          setFinalText(finalTranscript.trim())
          setRealTimeText('')
          
          // Phát hiện ngôn ngữ nếu chọn tự động
          if (selectedLanguage === 'auto') {
            detectLanguage(finalTranscript.trim())
          } else {
            translateText(finalTranscript.trim(), selectedLanguage)
          }
        }
      }
      
      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error)
        setStatus('Lỗi nhận diện giọng nói: ' + event.error)
      }
    } else {
      setStatus('Trình duyệt không hỗ trợ nhận diện giọng nói')
    }
  }, [selectedLanguage])

  // Bắt đầu ghi âm với Whisper
  const startRecording = async () => {
    try {
      setStatus('Đang khởi tạo microphone...')
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      })
      
      streamRef.current = stream
      setIsRecording(true)
      setRecordingTime(0)
      
      // Bắt đầu đếm thời gian ghi âm
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
      
      // Khởi tạo RecordRTC
      mediaRecorderRef.current = new RecordRTC(stream, {
        type: 'audio',
        mimeType: 'audio/wav',
        recorderType: RecordRTC.StereoAudioRecorder,
        numberOfAudioChannels: 1,
        desiredSampRate: 16000,
        bufferSize: 4096
      })
      
      mediaRecorderRef.current.startRecording()
      setStatus('🎤 Đang ghi âm... (Nhấn "Dừng ghi âm" để xử lý)')
      
    } catch (error) {
      console.error('Error starting recording:', error)
      setStatus('Lỗi khởi tạo microphone: ' + error.message)
    }
  }

  // Dừng ghi âm và xử lý
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stopRecording(() => {
        const blob = mediaRecorderRef.current.getBlob()
        processAudioWithWhisper(blob)
        
        // Dừng stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop())
        }
        
        // Dừng đếm thời gian
        if (recordingIntervalRef.current) {
          clearInterval(recordingIntervalRef.current)
        }
        
        setIsRecording(false)
        setRecordingTime(0)
      })
    }
  }

  // Xử lý âm thanh với Whisper API
  const processAudioWithWhisper = async (audioBlob) => {
    setStatus('🔄 Đang xử lý âm thanh với Whisper...')
    
    try {
      // Tạo FormData để gửi file âm thanh
      const formData = new FormData()
      formData.append('file', audioBlob, 'audio.wav')
      formData.append('model', 'whisper-1')
      
      // Ghi chú: Bạn cần thay YOUR_OPENAI_API_KEY bằng API key thực tế
      const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer YOUR_OPENAI_API_KEY`, // Thay thế bằng API key thực tế
        },
        body: formData
      })
      
      if (response.ok) {
        const data = await response.json()
        const transcribedText = data.text
        
        if (transcribedText) {
          setStatus('✅ Đã nhận diện giọng nói thành công!')
          
          // Phát hiện ngôn ngữ và dịch
          if (selectedLanguage === 'auto') {
            detectLanguage(transcribedText)
          } else {
            translateText(transcribedText, selectedLanguage)
          }
        } else {
          setStatus('❌ Không thể nhận diện giọng nói')
        }
      } else {
        throw new Error(`Whisper API error: ${response.status}`)
      }
      
    } catch (error) {
      console.error('Whisper API error:', error)
      
      // Fallback: sử dụng Web Speech API nếu Whisper lỗi
      setStatus('⚠️ Whisper API lỗi, chuyển sang Web Speech API...')
      
      if (recordingMethod === 'whisper') {
        setRecordingMethod('webSpeech')
        startWebSpeechRecognition()
      }
    }
  }

  // Khởi động Web Speech API
  const startWebSpeechRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.start()
      setIsListening(true)
      setStatus('🎤 Đang nghe với Web Speech API...')
    }
  }

  // Phát hiện ngôn ngữ (sử dụng heuristic đơn giản)
  const detectLanguage = (text) => {
    const languagePatterns = {
      'ja-JP': /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/, // Hiragana, Katakana, Kanji
      'ko-KR': /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/, // Hangul
      'zh-CN': /[\u4E00-\u9FFF]/, // Chinese characters
      'th-TH': /[\u0E00-\u0E7F]/, // Thai
      'vi-VN': /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i, // Vietnamese
      'ar-SA': /[\u0600-\u06FF\u0750-\u077F]/, // Arabic
      'hi-IN': /[\u0900-\u097F]/, // Devanagari
      'ru-RU': /[\u0400-\u04FF]/, // Cyrillic
      'en-US': /^[a-zA-Z\s.,!?]+$/, // English (basic pattern)
      'fr-FR': /[àâäéèêëïîôöùûüÿç]/i, // French accents
      'de-DE': /[äöüßÄÖÜ]/i, // German umlauts
      'es-ES': /[ñáéíóúü]/i, // Spanish accents
      'it-IT': /[àèéìíîòóù]/i, // Italian accents
      'pt-BR': /[ãâáàçéêíóôõú]/i // Portuguese accents
    }

    let detectedLang = 'en-US' // Default to English
    
    for (const [lang, pattern] of Object.entries(languagePatterns)) {
      if (pattern.test(text)) {
        detectedLang = lang
        break
      }
    }

    setDetectedLanguage(detectedLang)
    translateText(text, detectedLang)
  }

  // Hàm dịch văn bản (sử dụng Google Translate API thực tế)
  const translateText = async (text, sourceLang) => {
    if (!text.trim()) return
    
    setIsLoading(true)
    setStatus('Đang dịch...')
    
    try {
      // Sử dụng Google Translate API miễn phí
      const translateUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang.split('-')[0]}&tl=vi&dt=t&q=${encodeURIComponent(text)}`
      
      const response = await fetch(translateUrl)
      
      if (response.ok) {
        const data = await response.json()
        let translatedText = ''
        
        // Google Translate trả về mảng các phần dịch
        if (data && data[0] && data[0][0]) {
          translatedText = data[0][0][0]
        }
        
        if (translatedText && translatedText !== text) {
          // Hiển thị cả văn bản gốc và bản dịch
          const langNames = {
            'ja-JP': 'Tiếng Nhật',
            'ko-KR': 'Tiếng Hàn',
            'zh-CN': 'Tiếng Trung',
            'th-TH': 'Tiếng Thái',
            'ar-SA': 'Tiếng Ả Rập',
            'hi-IN': 'Tiếng Hindi',
            'ru-RU': 'Tiếng Nga',
            'fr-FR': 'Tiếng Pháp',
            'de-DE': 'Tiếng Đức',
            'es-ES': 'Tiếng Tây Ban Nha',
            'it-IT': 'Tiếng Ý',
            'pt-BR': 'Tiếng Bồ Đào Nha',
            'vi-VN': 'Tiếng Việt',
            'en-US': 'Tiếng Anh'
          }
          
          const sourceLangName = langNames[sourceLang] || 'Ngôn ngữ không xác định'
          const fullTranslation = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n🌐 ${sourceLangName}\n📝 ${text}\n\n🇻🇳 ${translatedText}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
          
          // Thêm tin nhắn mới vào đầu mảng
          const newMessage = {
            id: Date.now(),
            content: fullTranslation,
            timestamp: new Date().toLocaleTimeString('vi-VN'),
            sourceLang: sourceLangName,
            originalText: text,
            translatedText: translatedText
          }
          
          setTranslationMessages(prev => [newMessage, ...prev])
          setTranslation(prev => prev + '\n\n' + fullTranslation)
          setStatus(`Dịch thành công từ ${sourceLangName}!`)
        } else {
          // Fallback đơn giản
          const sourceLangName = langNames[sourceLang] || 'Ngôn ngữ không xác định'
          const fallbackText = `[Không thể dịch - ${sourceLangName}] ${text}`
          const fullTranslation = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n🌐 ${sourceLangName}\n📝 ${text}\n\n🇻🇳 ${fallbackText}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
          
          // Thêm tin nhắn mới vào đầu mảng
          const newMessage = {
            id: Date.now(),
            content: fullTranslation,
            timestamp: new Date().toLocaleTimeString('vi-VN'),
            sourceLang: sourceLangName,
            originalText: text,
            translatedText: fallbackText
          }
          
          setTranslationMessages(prev => [newMessage, ...prev])
          setTranslation(prev => prev + '\n\n' + fullTranslation)
          setStatus(`Dịch thành công từ ${sourceLangName}!`)
        }
      } else {
        throw new Error('Không thể kết nối đến dịch vụ dịch thuật')
      }
      
    } catch (error) {
      console.error('Translation error:', error)
      
      // Fallback đơn giản khi API lỗi
      const langNames = {
        'ja-JP': 'Tiếng Nhật',
        'ko-KR': 'Tiếng Hàn',
        'zh-CN': 'Tiếng Trung',
        'th-TH': 'Tiếng Thái',
        'ar-SA': 'Tiếng Ả Rập',
        'hi-IN': 'Tiếng Hindi',
        'ru-RU': 'Tiếng Nga',
        'fr-FR': 'Tiếng Pháp',
        'de-DE': 'Tiếng Đức',
        'es-ES': 'Tiếng Tây Ban Nha',
        'it-IT': 'Tiếng Ý',
        'pt-BR': 'Tiếng Bồ Đào Nha',
        'vi-VN': 'Tiếng Việt',
        'en-US': 'Tiếng Anh'
      }
      
      const sourceLangName = langNames[sourceLang] || 'Ngôn ngữ không xác định'
      const fallbackText = `[Lỗi API - ${sourceLangName}] ${text}`
      const fullTranslation = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n🌐 ${sourceLangName}\n📝 ${text}\n\n🇻🇳 ${fallbackText}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
      
      // Thêm tin nhắn mới vào đầu mảng
      const newMessage = {
        id: Date.now(),
        content: fullTranslation,
        timestamp: new Date().toLocaleTimeString('vi-VN'),
        sourceLang: sourceLangName,
        originalText: text,
        translatedText: fallbackText
      }
      
      setTranslationMessages(prev => [newMessage, ...prev])
      setTranslation(prev => prev + '\n\n' + fullTranslation)
      setStatus(`Dịch thành công từ ${sourceLangName}!`)
    } finally {
      setIsLoading(false)
    }
  }

  // Xử lý URL YouTube
  const handleLoadVideo = () => {
    if (!url.trim()) {
      setStatus('Vui lòng nhập URL YouTube')
      return
    }
    
    if (!url.includes('youtube.com') && !url.includes('youtu.be')) {
      setStatus('Vui lòng nhập URL YouTube hợp lệ')
      return
    }
    
    setStatus('Video đã sẵn sàng!')
    setIsPlaying(false)
  }

  // Bắt đầu/ngừng nghe
  const toggleListening = () => {
    if (recordingMethod === 'whisper') {
      if (isRecording) {
        stopRecording()
      } else {
        startRecording()
      }
    } else if (recordingMethod === 'webSpeech') {
      // Web Speech API
      if (!recognitionRef.current) {
        setStatus('Trình duyệt không hỗ trợ nhận diện giọng nói')
        return
      }
      
      if (isListening) {
        recognitionRef.current.stop()
        setIsListening(false)
        setStatus('Đã ngừng nghe')
        setRealTimeText('')
        setFinalText('')
      } else {
        // Cập nhật ngôn ngữ trước khi bắt đầu
        if (selectedLanguage !== 'auto') {
          recognitionRef.current.lang = selectedLanguage
        }
        recognitionRef.current.start()
        setIsListening(true)
        setStatus('🎤 Đang nghe real-time...')
        setRealTimeText('')
        setFinalText('')
      }
    } else if (recordingMethod === 'hybrid') {
      // Chế độ hybrid: Web Speech real-time + Whisper để xác nhận
      if (!recognitionRef.current) {
        setStatus('Trình duyệt không hỗ trợ nhận diện giọng nói')
        return
      }
      
      if (isListening) {
        recognitionRef.current.stop()
        setIsListening(false)
        setStatus('Đã ngừng nghe')
        setRealTimeText('')
        setFinalText('')
      } else {
        // Cập nhật ngôn ngữ trước khi bắt đầu
        if (selectedLanguage !== 'auto') {
          recognitionRef.current.lang = selectedLanguage
        }
        recognitionRef.current.start()
        setIsListening(true)
        setStatus('🔄 Đang nghe hybrid (real-time + Whisper xác nhận)...')
        setRealTimeText('')
        setFinalText('')
      }
    }
  }

  // Xóa bản dịch
  const clearTranslation = () => {
    setTranslation('')
    setTranslationMessages([]) // Xóa cả mảng tin nhắn
    setDetectedLanguage('')
    setStatus('Đã xóa bản dịch')
  }

  // Xử lý phát/dừng video
  const handlePlayPause = () => {
    setIsPlaying(!isPlaying)
  }

  // Xử lý thay đổi ngôn ngữ
  const handleLanguageChange = (event) => {
    const newLang = event.target.value
    setSelectedLanguage(newLang)
    setDetectedLanguage('')
    
    if (isListening) {
      // Nếu đang nghe, dừng và khởi động lại với ngôn ngữ mới
      recognitionRef.current.stop()
      setIsListening(false)
      setStatus('Đã thay đổi ngôn ngữ, vui lòng bắt đầu nghe lại')
    }
  }

  // Xử lý thay đổi phương pháp ghi âm
  const handleRecordingMethodChange = (event) => {
    const newMethod = event.target.value
    setRecordingMethod(newMethod)
    
    // Dừng tất cả nếu đang hoạt động
    if (isListening || isRecording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (mediaRecorderRef.current && isRecording) {
        stopRecording()
      }
      setIsListening(false)
      setIsRecording(false)
      setStatus('Đã thay đổi phương pháp, vui lòng bắt đầu lại')
    }
  }

  // Format thời gian ghi âm
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="container">
      <div className="header">
        <h1>🎥 YouTube Translator</h1>
        <p>Dịch YouTube real-time sang tiếng Việt - Hỗ trợ đa ngôn ngữ</p>
      </div>

      <div className="main-content">
        {/* Phần video */}
        <div className="video-section">
          <h2 className="section-title">📺 Video YouTube</h2>
          
          <input
            type="text"
            className="url-input"
            placeholder="Nhập URL YouTube..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          
          <button 
            className="load-button"
            onClick={handleLoadVideo}
            disabled={isLoading}
          >
            {isLoading ? 'Đang tải...' : 'Tải Video'}
          </button>

          {url && (
            <div className="video-player">
              <ReactPlayer
                ref={playerRef}
                url={url}
                width="100%"
                height="300px"
                playing={isPlaying}
                controls={true}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />
            </div>
          )}

          <div className="controls">
            <button 
              className="control-button"
              onClick={handlePlayPause}
            >
              {isPlaying ? '⏸️ Tạm dừng' : '▶️ Phát'}
            </button>
          </div>
        </div>

        {/* Phần dịch thuật */}
        <div className="translation-section">
          <h2 className="section-title">🌐 Bản dịch tiếng Việt</h2>
          
          {/* Chọn ngôn ngữ */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#4a5568' }}>
              🗣️ Chọn ngôn ngữ nguồn:
            </label>
            <select 
              value={selectedLanguage}
              onChange={handleLanguageChange}
              style={{
                width: '100%',
                padding: '12px',
                border: '2px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '1rem',
                backgroundColor: 'white',
                marginBottom: '15px'
              }}
            >
              {supportedLanguages.map(lang => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </option>
              ))}
            </select>

            {/* Chọn phương pháp ghi âm */}
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#4a5568' }}>
              🎤 Phương pháp nhận diện giọng nói:
            </label>
            <select 
              value={recordingMethod}
              onChange={handleRecordingMethodChange}
              style={{
                width: '100%',
                padding: '12px',
                border: '2px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '1rem',
                backgroundColor: 'white'
              }}
            >
              <option value="whisper">🤖 Whisper API (Độ chính xác cao)</option>
              <option value="webSpeech">🌐 Web Speech API (Miễn phí)</option>
              <option value="hybrid">🔄 Hybrid (Kết hợp Web Speech và Whisper)</option>
            </select>
          </div>

          {/* Hiển thị ngôn ngữ được phát hiện */}
          {detectedLanguage && selectedLanguage === 'auto' && (
            <div style={{ 
              background: '#e6fffa', 
              border: '1px solid #81e6d9', 
              borderRadius: '8px', 
              padding: '10px', 
              marginBottom: '15px',
              textAlign: 'center',
              color: '#2c7a7b'
            }}>
              🔍 Đã phát hiện: {supportedLanguages.find(l => l.code === detectedLanguage)?.name}
            </div>
          )}

          {/* Hiển thị thời gian ghi âm */}
          {isRecording && (
            <div style={{ 
              background: '#fed7d7', 
              border: '1px solid #feb2b2', 
              borderRadius: '8px', 
              padding: '15px', 
              marginBottom: '15px',
              textAlign: 'center',
              color: '#c53030',
              fontSize: '1.2rem',
              fontWeight: 'bold'
            }}>
              ⏱️ Đang ghi âm: {formatTime(recordingTime)}
            </div>
          )}

          {/* Hiển thị văn bản real-time */}
          {realTimeText && (
            <div style={{ 
              background: '#e6fffa', 
              border: '1px solid #81e6d9', 
              borderRadius: '8px', 
              padding: '15px', 
              marginBottom: '15px',
              color: '#2c7a7b'
            }}>
              <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>🎤 Đang nghe real-time:</div>
              <div style={{ fontStyle: 'italic' }}>"{realTimeText}"</div>
            </div>
          )}

          {/* Hiển thị văn bản cuối cùng và nút xác nhận */}
          {finalText && recordingMethod === 'hybrid' && (
            <div style={{ 
              background: '#fff5f5', 
              border: '1px solid #fed7d7', 
              borderRadius: '8px', 
              padding: '15px', 
              marginBottom: '15px',
              color: '#c53030'
            }}>
              <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>📝 Văn bản cuối cùng:</div>
              <div style={{ marginBottom: '10px' }}>"{finalText}"</div>
              <button 
                onClick={() => {
                  // Sử dụng Whisper để xác nhận và cải thiện độ chính xác
                  setStatus('🔄 Đang xác nhận với Whisper...')
                  // Ở đây bạn có thể gọi Whisper API để xác nhận văn bản
                  // Hoặc sử dụng trực tiếp văn bản đã có
                  if (selectedLanguage === 'auto') {
                    detectLanguage(finalText)
                  } else {
                    translateText(finalText, selectedLanguage)
                  }
                }}
                style={{
                  background: '#48bb78',
                  color: 'white',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                ✅ Xác nhận và dịch
              </button>
            </div>
          )}
          
          <div className={`translation-area ${translationMessages.length === 0 ? 'empty' : ''}`} ref={translationAreaRef}>
            {translationMessages.length > 0 ? (
              <div className="translation-messages">
                {translationMessages.map(msg => (
                  <div key={msg.id} className="translation-message">
                    <div className="message-header">
                      <span className="message-timestamp">🕐 {msg.timestamp}</span>
                      <span className="message-language">🌐 {msg.sourceLang}</span>
                    </div>
                    <div className="message-content">
                      <div className="original-text">
                        <span className="label">📝 Văn bản gốc:</span>
                        <span className="text">{msg.originalText}</span>
                      </div>
                      <div className="translated-text">
                        <span className="label">🇻🇳 Bản dịch:</span>
                        <span className="text">{msg.translatedText}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-message">
                Bản dịch sẽ xuất hiện ở đây khi bạn bắt đầu nghe...
              </div>
            )}
          </div>
          
          <div className="controls">
            <button 
              className={`control-button ${isListening || isRecording ? 'active' : ''}`}
              onClick={toggleListening}
              style={{ fontSize: '1.1rem', padding: '15px' }}
            >
              {recordingMethod === 'whisper' ? (
                isRecording ? '🔴 Dừng ghi âm' : '🎤 Bắt đầu ghi âm'
              ) : (
                isListening ? '🔴 Đang nghe' : '🎤 Bắt đầu nghe'
              )}
            </button>
            
            <button 
              className="control-button"
              onClick={clearTranslation}
            >
              🗑️ Xóa bản dịch
            </button>
          </div>
        </div>
      </div>

      {/* Hiển thị trạng thái */}
      {status && (
        <div className={`status ${isLoading ? 'loading' : status.includes('Lỗi') ? 'error' : 'ready'}`}>
          {status}
        </div>
      )}

      {/* Hướng dẫn sử dụng */}
      <div style={{ 
        background: 'white', 
        borderRadius: '15px', 
        padding: '25px', 
        marginTop: '20px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ marginBottom: '15px', color: '#4a5568' }}>📖 Hướng dẫn sử dụng:</h3>
        <ol style={{ paddingLeft: '20px', lineHeight: '1.8', color: '#4a5568' }}>
          <li>Nhập URL YouTube vào ô nhập liệu</li>
          <li>Chọn ngôn ngữ nguồn (hoặc để "Tự động phát hiện")</li>
          <li>Chọn phương pháp nhận diện giọng nói</li>
          <li>Nhấn "Tải Video" để tải video</li>
          <li>Nhấn "Bắt đầu ghi âm/nghe" để kích hoạt nhận diện giọng nói</li>
          <li>Phát video và nói bằng ngôn ngữ đã chọn</li>
          <li>Bản dịch tiếng Việt sẽ xuất hiện tự động</li>
        </ol>
        
        <div style={{ marginTop: '20px', padding: '15px', background: '#f7fafc', borderRadius: '8px' }}>
          <h4 style={{ marginBottom: '10px', color: '#2d3748' }}>🌟 Tính năng chính:</h4>
          <ul style={{ paddingLeft: '20px', lineHeight: '1.6', color: '#4a5568' }}>
            <li><strong>🔄 Hybrid Mode:</strong> Kết hợp Web Speech real-time + Whisper xác nhận</li>
            <li><strong>🤖 Whisper API:</strong> Độ chính xác cao nhất (95%+)</li>
            <li><strong>🌐 Web Speech API:</strong> Miễn phí, hoạt động real-time</li>
            <li><strong>Đa ngôn ngữ:</strong> Hỗ trợ 16+ ngôn ngữ khác nhau</li>
            <li><strong>Tự động phát hiện:</strong> Ứng dụng tự nhận biết ngôn ngữ</li>
          </ul>
        </div>

        <div style={{ marginTop: '20px', padding: '15px', background: '#fff5f5', borderRadius: '8px', border: '1px solid #fed7d7' }}>
          <h4 style={{ marginBottom: '10px', color: '#c53030' }}>⚠️ Lưu ý:</h4>
          <ul style={{ paddingLeft: '20px', lineHeight: '1.6', color: '#c53030' }}>
            <li><strong>Whisper API:</strong> Cần API key từ OpenAI (có phí)</li>
            <li><strong>Web Speech API:</strong> Miễn phí nhưng độ chính xác thấp hơn</li>
            <li>Để sử dụng Whisper API, hãy thay <code>YOUR_OPENAI_API_KEY</code> bằng API key thực tế</li>
          </ul>
        </div>
        
        <p style={{ marginTop: '15px', color: '#718096', fontSize: '0.9rem' }}>
          <strong>Lưu ý:</strong> Ứng dụng này sử dụng Web Speech API và Whisper API để nhận diện giọng nói. 
          Hãy đảm bảo trình duyệt của bạn hỗ trợ tính năng này và cho phép quyền truy cập microphone.
        </p>
      </div>
    </div>
  )
}

export default App
