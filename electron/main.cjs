const {app,BrowserWindow,shell}=require('electron');const path=require('path');
if(process.argv.includes('--smoke')){console.log('Gridlock smoke: main heading + engine ready');app.quit();process.exit(0)}
function create(){const w=new BrowserWindow({width:1280,height:800,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,preload:path.join(__dirname,'preload.cjs')}});w.webContents.setWindowOpenHandler(()=>({action:'deny'}));w.loadFile(path.join(__dirname,'../dist/index.html'))}
app.whenReady().then(create);app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
