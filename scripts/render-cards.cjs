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
 const backRecord={index:'back',source:'back-source.png',crop:[264,162,1490,2373],background:'#080e17',ink:'#a7c4d6'};
 const {data:backPixels}=await sharp(path.join(source,'back-source.png')).extract({left:264,top:162,width:1490,height:2373}).resize(600,960).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const backRGB=Buffer.alloc(600*960*3),ink=[167,196,214],background=[8,14,23];
 for(let p=0;p<600*960;p++){
  const offset=p*4,alpha=backPixels[offset+3]/255;
  const luminance=(backPixels[offset]*.2126+backPixels[offset+1]*.7152+backPixels[offset+2]*.0722)/255;
  for(let ch=0;ch<3;ch++)backRGB[p*3+ch]=Math.round(ink[ch]*(.14+.86*luminance)*alpha+background[ch]*(1-alpha));
 }
 await sharp(backRGB,{raw:{width:600,height:960,channels:3}}).webp({lossless:true,effort:5}).toFile(path.join(out,'back.webp'));
 if(process.argv.includes('--back-only')){
  const records=JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8')).filter(c=>c.index!=='back');
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify([...records,backRecord],null,2));
  console.log('Updated blue-black starburst back from the supplied image.');return;
 }
 const art=Object.fromEntries(fs.readdirSync(source).filter(n=>n.endsWith('.png')&&n!=='back-source.png').map(n=>[n.slice(0,-4),uri(path.join(source,n),'image/png')]));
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
   const data=await page.evaluate(({layout,lines,size})=>{
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),images=window.cardImages;
    ctx.fillStyle='#080e17';ctx.fillRect(0,0,600,960);ctx.drawImage(images.frame,36,60,528,840);
    ctx.textAlign='center';ctx.textBaseline='middle';
    function text(value,x,y,size,color='#d6e5ee',family='qingke-yuwei'){
      ctx.font=`${size}px "${family}"`;ctx.fillStyle=color;
      if(ctx.measureText(value).width>410)ctx.font=`${size*410/ctx.measureText(value).width}px "${family}"`;
      ctx.fillText(value,x,y);
    }
    text(layout.heading,300,122,32);
    if(layout.extraRays)ctx.drawImage(images.rays,211,161,178,178);
    ctx.drawImage(images[layout.token],300-size[0]/2,250-size[1]/2,size[0],size[1]);
    lines.forEach((line,j)=>text(line,300,520-(lines.length-1)*22+j*44,25));
    ctx.strokeStyle='#456478';ctx.beginPath();ctx.moveTo(281,627);ctx.lineTo(319,627);ctx.stroke();text(layout.author,300,659,19,'#8faebe');
    if(layout.title)text(layout.title,300,798,30);
    text(layout.footer,300,layout.title?840:820,layout.title?20:30,'#b3cbd9');
    return canvas.toDataURL('image/png').split(',')[1];
   },{layout,lines,size});
   const name=String(c.index).padStart(2,'0');
   // Remove the former exterior black gutter. Keep the collage frame itself.
   await sharp(Buffer.from(data,'base64')).extract({left:36,top:60,width:528,height:840}).resize(600,960).webp({lossless:true,effort:5}).toFile(path.join(out,name+'.webp'));
   manifest.push({index:c.index,...layout,lines,tokenSize:size});
  }
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify([...manifest,backRecord],null,2));
  console.log('Rendered 78 faces and one back with local Qingke/Brunella fonts.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
