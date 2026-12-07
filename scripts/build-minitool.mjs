// 构建小红书小工具离线包：IIFE 经典脚本 + Chrome 61 基线回退 + 体积/结构审计。
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'minitool-dist');
const skillScripts='C:/Users/15957/.claude/skills/minitool-zip-builder/scripts';

function modernCssFallbacks(css){
 const extras=[];
 const transformed=css.replace(/([^{}]+)\{([^{}]*)\}/g,(whole,selector,decls)=>{
  if(selector.includes(':focus-visible')&&!selector.includes(':not(:focus-visible)')){
   extras.push(selector.replace(/:focus-visible/g,':focus')+'{'+decls+'}');
  }
  const output=[];
  for(const raw of decls.split(';')){
   const decl=raw.trim();if(!decl)continue;
   const colon=decl.indexOf(':');if(colon<0){output.push(decl);continue;}
   const prop=decl.slice(0,colon).trim(),value=decl.slice(colon+1).trim();
   if(/svh|dvh|lvh/.test(value))output.push(`${prop}:${value.replace(/(svh|dvh|lvh)/g,'vh')}`);
   if(prop==='gap')output.push(`grid-gap:${value}`);
   else if(prop==='row-gap')output.push(`grid-row-gap:${value}`);
   else if(prop==='column-gap')output.push(`grid-column-gap:${value}`);
   if(prop==='inset'){
    const v=value.split(/\s+/);
    const [t,r,b,l]=v.length===1?[v[0],v[0],v[0],v[0]]
     :v.length===2?[v[0],v[1],v[0],v[1]]
     :v.length===3?[v[0],v[1],v[2],v[1]]
     :[v[0],v[1],v[2],v[3]];
    output.push(`top:${t}`, `right:${r}`, `bottom:${b}`, `left:${l}`);
   }
   output.push(`${prop}:${value}`);
  }
  return selector+'{'+output.join(';')+'}';
 });
 return transformed+(extras.length?`@supports not selector(:focus-visible){${extras.join('')}}`:'');
}

const html=`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="color-scheme" content="light">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#eef3fb">
<title>「共时文学」塔罗</title>
<style>*,*::before,*::after{box-sizing:border-box}html,body{height:100%}body{margin:0;-webkit-tap-highlight-color:transparent}</style>
<link rel="stylesheet" href="./style.css">
</head>
<body class="is-minitool">
<div id="app"></div>
<script src="./app.js"></script>
</body>
</html>
`;

await build({configFile:path.join(root,'vite.config.minitool.js'),mode:'production',logLevel:'warn'});

fs.rmSync(path.join(out,'licenses'),{recursive:true,force:true});
const cssFile=path.join(out,'style.css');
let css=fs.readFileSync(cssFile,'utf8');
// 小工具只接受 woff/woff2；Libre Baskerville 已转为 woff2 子集，保留字体本身。
for(const name of fs.readdirSync(path.join(out,'assets'))){if(/\.ttf$/i.test(name))fs.rmSync(path.join(out,'assets',name));}
fs.writeFileSync(cssFile,modernCssFallbacks(css));
fs.writeFileSync(path.join(out,'index.html'),html);

const manifest=spawnSync(process.execPath,[path.join(skillScripts,'write_manifest.mjs'),out,'false'],{stdio:'inherit'});
if(manifest.status!==0)process.exit(manifest.status??1);
const audit=spawnSync(process.execPath,[path.join(skillScripts,'audit_artifact.mjs'),out],{stdio:'inherit'});
if(audit.status!==0)process.exit(audit.status??1);
console.log('Mini-tool artifact ready:',out);
