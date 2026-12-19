const {contextBridge}=require('electron');contextBridge.exposeInMainWorld('gridlock',{version:'1.0.0',platform:process.platform});
