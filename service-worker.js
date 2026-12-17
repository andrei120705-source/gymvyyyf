const CACHE_NAME = 'project-atlant-pro-v16';
const DYNAMIC_CACHE_NAME = 'project-atlant-pro-dynamic-v16';

// Статические ресурсы для стратегии Cache First
const STATIC_ASSETS = [
    './',
    './index.html',
    './atlas.js','./diary.css','./news.json',
    './plans.js',
    './diary-excel.js',
    './exceljs.min.js',
    './kidyn-plans.js',
    './dumbbell.png',
    './arm-catalog.js',
    './vault.js','./purify.min.js','./Sortable.min.js',
    './manifest.json',

    './atlant-192.png','./atlant-512.png',
    './tailwind.js',
    './vue.global.prod.js',
    './chart.js',
];
const atlasFiles=['three.min.js','atlas/male.bin','atlas/female.bin','atlas/arm.bin',...Array.from({length:6},(_,i)=>'atlas/map'+i+'.jpg')];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE_NAME).then(c=>Promise.allSettled(atlasFiles.map(path=>c.add('./'+path))))));
self.addEventListener('install', e=>e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(STATIC_ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate', e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('project-atlant-pro-') && k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', e=>{
    if(e.request.method==='GET' && e.request.url.startsWith(self.registration.scope))
        e.respondWith(caches.open(CACHE_NAME).then(c=>c.match(e.request, {ignoreSearch:e.request.mode==='navigate'})).then(hit=>hit || fetch(e.request)));
});
