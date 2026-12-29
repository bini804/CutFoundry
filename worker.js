'use strict';
importScripts('engine.js');
self.onmessage=({data})=>{
  try {
    self.postMessage({result:solve(data.text,data.length,data.kerf)});
  } catch(error) {
    self.postMessage({error:error.message});
  }
};
