import { planAI } from './tactics-ai.js';

self.onmessage=({data})=>{
  try{self.postMessage({id:data.id,orders:planAI(data.state,data.side,{seed:Number.isFinite(data.seed)?data.seed:undefined})});}
  catch(error){self.postMessage({id:data.id,error:String(error.message??error)});}
};
