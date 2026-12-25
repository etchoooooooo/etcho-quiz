// Dedicated short-lived worker. Codecs and the source file stay on the device.
import {pack} from './vendor/codecs/pack.js';
self.onmessage=async({data:{source,draco,ktx}})=>{
 try{
  let encoder;
  if(draco){
   const {default:create}=await import('./vendor/codecs/draco_encoder.js');
   encoder=await create({locateFile:path=>new URL('./vendor/codecs/'+path,import.meta.url).href});
  }
  const output=await pack(source,draco,ktx,encoder);
  self.postMessage(output,[output.buffer])
 }catch(error){console.error(error);self.postMessage(null)}
};
