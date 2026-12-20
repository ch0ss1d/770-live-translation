import { defineConfig } from 'cf/config'
export default defineConfig({
 worker:{
  name:'farbrengen-lab-770',
  entrypoint:'./build/origin.mjs',
  compatibilityDate:'2026-12-19',
  domains:['770translation.com'],
  workersDev:false,previewUrls:false,
  observability:{enabled:true,headSamplingRate:0.01,logs:{enabled:true,invocationLogs:false},traces:{enabled:true,headSamplingRate:0.01}}
 }
})
