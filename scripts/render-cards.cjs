// Rebuild the committed card art from collage sources + the existing deck text.
// Requires Playwright and sharp (set TAROT_TOOL_MODULES to a bundled node_modules).
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
function dependency(name){
 try{return require(name)}catch(error){
  if(process.env.TAROT_TOOL_MODULES)return require(path.join(process.env.TAROT_TOOL_MODULES,name));
  throw new Error(`Cannot load ${name}. Install the card-rendering tools or set TAROT_TOOL_MODULES to their node_modules directory.`,{cause:error});
 }
}
const {chromium}=dependency('playwright'),sharp=dependency('sharp');
const root=path.resolve(__dirname,'..');
const uri=(file,mime)=>`data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
(async()=>{
 const {writerDeck}=await import(pathToFileURL(path.join(root,'src/writers.mjs')));
 const {cardLayout,wrapQuote,tokenSize}=await import(pathToFileURL(path.join(root,'src/card-layout.mjs')));
 const source=path.join(root,'src/assets/collage'),out=path.join(root,'src/assets/cards');fs.mkdirSync(out,{recursive:true});
 // The supplied artwork includes a black surround; crop to the card itself.
 const cardCrop={left:160,top:96,width:922,height:1463};
 const backRecord={index:'back',source:'back-source.png',crop:[cardCrop.left,cardCrop.top,cardCrop.width,cardCrop.height]};
 await sharp(path.join(source,'back-source.png')).extract(cardCrop).resize(600,960).webp({quality:82,effort:5}).toFile(path.join(out,'back.webp'));
 if(process.argv.includes('--back-only')){
  const records=JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8')).filter(c=>c.index!=='back');
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify([...records,backRecord],null,2));
  console.log('Updated card back from the supplied image.');return;
 }
 const baseNames=['face-major','face-wands','face-cups','face-swords','face-pentacles'];
 const art=Object.fromEntries(fs.readdirSync(source).filter(n=>n.endsWith('.png')&&!n.startsWith('face-')&&n!=='back-source.png').map(n=>[n.slice(0,-4),uri(path.join(source,n),'image/png')]));
 for(const name of baseNames){const buf=await sharp(path.join(source,name+'.png')).extract(cardCrop).resize(600,960).png().toBuffer();art[name]='data:image/png;base64,'+buf.toString('base64');}
 const placements={
  'face-major':{tokenX:300,tokenY:400,quote:620,author:730,title:785,footer:825},
  'face-wands':{tokenX:300,tokenY:320,quote:505,author:624,title:672,footer:708},
  'face-cups':{tokenX:300,tokenY:270,quote:400,author:488,title:520,footer:548},
  'face-swords':{tokenX:300,tokenY:350,quote:510,author:612,title:650,footer:680},
  'face-pentacles':{tokenX:300,tokenY:230,quote:370,author:480,title:515,footer:545}
 };
 const fonts=Object.fromEntries(['qingke-yuwei','brunella-script'].map(n=>[n,uri(path.join(root,'src/assets/fonts',n+'.woff2'),'font/woff2')]));
 const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})});
 try{
  const page=await browser.newPage();
  await page.setContent('<canvas width="600" height="960"></canvas>');
  await page.evaluate(async({art,fonts})=>{
   window.cardImages={};for(const [key,src] of Object.entries(art)){const image=new Image();image.src=src;await image.decode();window.cardImages[key]=image;}
   for(const [name,src] of Object.entries(fonts)){const f=await new FontFace(name,`url(${src})`).load();document.fonts.add(f);}
  },{art,fonts});
  const manifest=[];
  for(const c of writerDeck){
   const layout=cardLayout(c);
   const metadata=await sharp(path.join(source,layout.token+'.png')).metadata();
   const size=tokenSize(metadata.width,metadata.height,c.index===19);
   const lines=wrapQuote(c.quote);
   const base=c.index<22?'face-major':c.suit==='权杖'?'face-wands':c.suit==='圣杯'?'face-cups':c.suit==='宝剑'?'face-swords':'face-pentacles';
   const pl=placements[base];
   const data=await page.evaluate(({layout,lines,size,base,pl})=>{
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),images=window.cardImages;
    ctx.drawImage(images[base],0,0,600,960);
    ctx.textAlign='center';ctx.textBaseline='middle';
    function text(value,x,y,size,color='#3d5a6b',family='qingke-yuwei'){
      ctx.font=`${size}px "${family}"`;ctx.fillStyle=color;
      if(ctx.measureText(value).width>410)ctx.font=`${size*410/ctx.measureText(value).width}px "${family}"`;
      ctx.fillText(value,x,y);
    }
    // 图案居中，所有文字留在纸面中部；英文统一放在下部，不再上下分置。
    if(layout.extraRays)ctx.drawImage(images.rays,pl.tokenX-80,pl.tokenY-80,160,160);
    ctx.drawImage(images[layout.token],pl.tokenX-size[0]/2,pl.tokenY-size[1]/2,size[0],size[1]);
    lines.forEach((line,j)=>text(line,300,pl.quote-(lines.length-1)*25+j*50,30));
    const quoteBottom=pl.quote+(lines.length-1)*25,divY=pl.author-22;
    if(divY>quoteBottom+8){ctx.strokeStyle='#8ea8c8';ctx.beginPath();ctx.moveTo(281,divY);ctx.lineTo(319,divY);ctx.stroke();}
    text(layout.author,300,pl.author,16,'#4f6d92');
    text(layout.titleZh,300,pl.title,20,'#2f4a6b');
    if(layout.footerZh)text(layout.footer,300,pl.footer,14,'#2f5f9e');
    else text(`${layout.heading} · ${layout.footer}`,300,pl.footer,14,'#2f5f9e');
    return canvas.toDataURL('image/png').split(',')[1];
   },{layout,lines,size,base,pl});
   const name=String(c.index).padStart(2,'0');
   await sharp(Buffer.from(data,'base64')).webp({quality:82,effort:5}).toFile(path.join(out,name+'.webp'));
   manifest.push({index:c.index,...layout,lines,tokenSize:size});
  }
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify([...manifest,backRecord],null,2));
  console.log('Rendered 78 faces and one back with local Qingke/Brunella fonts.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
