import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import {fileURLToPath,URL} from 'node:url';
import path from 'node:path';
const src=fileURLToPath(new URL('./src',import.meta.url));
export default defineConfig({
  base:'./',
  plugins:[vue()],
  define:{'__MINITOOL__':'true','process.env.NODE_ENV':'"production"'},
  resolve:{
    alias:[
      {find:/^\.\/useTilt$/,replacement:path.join(src,'minitool/useTilt.minitool.js')},
      {find:'@',replacement:src},
    ],
  },
  build:{
    target:['es2017','chrome61'],
    outDir:'minitool-dist',
    emptyOutDir:true,
    cssCodeSplit:false,
    modulePreload:false,
    assetsInlineLimit:0,
    rollupOptions:{
      input:path.join(src,'main.js'),
      output:{
        format:'iife',
        inlineDynamicImports:true,
        entryFileNames:'app.js',
        chunkFileNames:'[name].js',
        assetFileNames:asset=>asset.name&&asset.name.endsWith('.css')?'style.css':'assets/[name]-[hash][extname]',
      },
    },
  },
});
