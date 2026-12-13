import {defineConfig} from 'vite'; import react from '@vitejs/plugin-react'
import {copyFileSync,mkdirSync} from 'node:fs'
// File statis (manifest, sw, ikon) ada di root agar folder tetap satu; disalin ke dist saat build.
const statics=['manifest.json','sw.js','icon.svg']
export default defineConfig({plugins:[react(),{name:'copy-statics',apply:'build',closeBundle(){mkdirSync('dist',{recursive:true});statics.forEach(f=>copyFileSync(f,'dist/'+f))}}]})
