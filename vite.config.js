import {defineConfig} from 'vite'
export default defineConfig({
  base:'./',
  build:{
    target:'es2022',
    cssCodeSplit:false,
    modulePreload:false,
    assetsInlineLimit:0,
    chunkSizeWarningLimit:1200
  },
  server:{host:'127.0.0.1'},
  preview:{host:'127.0.0.1'}
})
