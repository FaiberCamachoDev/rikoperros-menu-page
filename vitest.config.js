import { mergeConfig, defineConfig } from 'vite'
import base from './vite.config.js'

export default mergeConfig(base, defineConfig({
  test: { environment: 'happy-dom', include: ['tests/**/*.test.js'] },
}))
