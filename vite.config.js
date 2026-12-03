import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        rewards: resolve(__dirname, 'rewards.html'),
        physics: resolve(__dirname, 'physics_gauntlet.html'),
        gameLab: resolve(__dirname, 'Game_Dev_Lab_3.html')
      }
    }
  }
});
