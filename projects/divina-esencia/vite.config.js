import {defineConfig} from 'vite';
export default defineConfig({
  base:'/pages/divina-esencia/',
  plugins:[{
    name:'normalize-generated-whitespace',
    enforce:'post',
    renderChunk:{
      order:'post',
      handler(code){
        return {code:code.replace(/[ \t]+$/gm,'').replace(/^ +(?=\t)/gm,''),map:null};
      }
    }
  }],
  build:{
    outDir:'../../pages/divina-esencia',emptyOutDir:true,chunkSizeWarningLimit:650,
    rollupOptions:{output:{manualChunks:{
      three:['three','three/addons/loaders/GLTFLoader.js','three/addons/environments/RoomEnvironment.js'],
      motion:['gsap','gsap/ScrollTrigger']
    }}}
  }
});
