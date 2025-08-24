import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    https: {
      key: fs.readFileSync('/path/to/your/private.key'),
      cert: fs.readFileSync('/path/to/your/certificate.crt')
    },
    host: '0.0.0.0',  // Đảm bảo Vite sẽ listen trên tất cả các địa chỉ IP
    port: 3000
  }
})
