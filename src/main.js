import {createApp} from 'vue';
import App from './App.vue';

import './style.css';
import './typography.css';
import './library.css';
import './minitool/compat.css';
import './typography-system.css';
import './layout-final.css';
// Chrome 61 没有 Flexbox gap；按实际布局行为检测，再决定是否启用外边距兜底。
function supportsFlexGap(){
 const flex=document.createElement('div');
 flex.style.position='absolute';flex.style.visibility='hidden';
 flex.style.display='flex';flex.style.flexDirection='column';flex.style.rowGap='1px';
 flex.appendChild(document.createElement('div'));flex.appendChild(document.createElement('div'));
 document.body.appendChild(flex);
 const supported=flex.scrollHeight===1;
 flex.parentNode.removeChild(flex);
 return supported;
}
if(supportsFlexGap())document.documentElement.classList.add('supports-flex-gap');
createApp(App).mount('#app');
