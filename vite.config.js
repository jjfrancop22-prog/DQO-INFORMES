import {defineConfig} from 'vite';
export default defineConfig({server:{watch:{ignored:['**/node_modules/**']},hmr:false},optimizeDeps:{noDiscovery:true,include:[]},build:{dynamicImportVarsOptions:{exclude:[/./]}}});
