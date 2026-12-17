function createAtlas(catalog,selection,applySelection){
 const {ref,computed,nextTick}=Vue
 const dialog=ref(null),canvas=ref(null),mode=ref('male'),zone=ref(''),deep=ref(false),status=ref('')
 const zones=new Map()
 function link(names,description,...ids){
  const items=ids.map(id=>catalog.find(x=>x.key===id)).filter(Boolean)
  for(const name of names.split('|'))zones.set(name,{description,items})
 }
 link('Грудь','Приводит плечо к центру корпуса. Жимы и сведения тренируют это движение.',33,34,35,36)
 link('Плечи|Дельтовидная мышца','Поднимает руку вперёд и в сторону, отводит её назад.',41,42,43,44)
 link('Спина','Широчайшие мышцы тянут плечо к корпусу и назад.',37,38,39,40,32)
 link('Трапеция','Управляет движением лопаток и помогает удерживать их в тягах.',40,43)
 link('Бицепс|Сухожилие бицепса','Бицепс сгибает локоть и разворачивает ладонь вверх. Сухожилие передаёт усилие.',9,10,11,12)
 link('Трицепс','Разгибает локоть в жимах и при дожиме за столом.',24,23,44,35)
 link('Пресс','Прямая мышца живота сгибает туловище.',50)
 link('Косые мышцы','Поворачивают и наклоняют туловище. В приседании помогают стабилизировать корпус.',46)
 link('Предплечье','Мышцы предплечья управляют кистью, хватом и поворотом ладони.',0,14,15,27,28,31,49)
 link('Кисть','Совместная работа пальцев и запястья помогает контролировать захват.',14,15,16,31)
 link('Ноги','Разгибание и сгибание ног в тазобедренных и коленных суставах.',45,46,47,48,51)
 link('Брахиалис','Плечевая мышца сгибает руку в локте при разных положениях ладони.',27,29,11)
 link('Плечелучевая мышца','Помогает сгибать локоть при нейтральном хвате.',27,28,29)
 link('Сгибатели кисти|Сухожилия сгибателей','Сгибают кисть к ладони, помогают удерживать захват.',31,15,8)
 link('Ягодицы','Разгибают бедро при подъёме из приседа и в жиме ногами.',46,47)
 link('Квадрицепс','Разгибает колено при подъёме и в жиме ногами.',45,46,47)
 link('Задняя поверхность бедра','Сгибает колено и помогает разгибать бедро.',48)
 link('Голень|Икры|Стопа','Мышцы голени поднимают пятку при опоре на носок.',51)
 link('Супинатор','Поворачивает предплечье ладонью вверх при согнутом локте.',49)
 link('Пронатор|Квадратный пронатор','Поворачивает предплечье ладонью вниз при согнутом локте.',0,1,2,3,49)
 link('Разгибатели кисти|Сухожилия разгибателей','Отводят кисть к тыльной стороне. В этих упражнениях стабилизируют запястье.',28,29)
 link('Отведение кисти','Движение кисти в сторону большого пальца. В армрестлинге его называют «луч».',14,17,25)
 link('Большой палец|Мышцы большого пальца','Участвует в захвате и удержании ремня при пронации.',0,16)
 link('Пальцы|Глубокий сгибатель пальцев|Мышцы мизинца','Участвуют в удержании ручки и контроле хвата.',15,16,31)
 link('Разгибатели пальцев','Распрямляют пальцы. В каталоге пока нет отдельного упражнения на это движение.')
 link('Локтевая коллатеральная связка|Лучевая коллатеральная связка','Стабилизирует локтевой сустав. Связка не сокращается как мышца, отдельного силового упражнения для неё нет.')
 const info=computed(()=>zones.get(zone.value)),choices=ref([])
 let display,scene,cam,root,drag,token=0,observer
 const textures=new Map()
 function render(){
  if(!root)return
  for(const m of root.children){
   const inner=['Брахиалис','Супинатор','Квадратный пронатор','Глубокий сгибатель пальцев'].includes(m.name)
   m.visible=!deep.value||inner||m.userData.tone===3||['Кисть','Пальцы','Большой палец','Дельтовидная мышца','Предплечье'].includes(m.name)
   m.material.emissive.set(zone.value&&m.name===zone.value?0x86c42e:0)
  }
  display.render(scene,cam)
 }
 function fit(){
  if(!root)return
  const w=canvas.value.clientWidth,h=canvas.value.clientHeight
  if(!w||!h)return
  const r=w/h,k=Math.max(4.44,(mode.value==='arm'?1.2:3)/r)
  display.setSize(w,h,false)
  Object.assign(cam,{left:-k*r,right:k*r,top:k,bottom:-k})
  cam.updateProjectionMatrix();render()
 }
 function clear(){
  token++;drag=null;observer?.disconnect()
  if(root){for(const m of root.children){m.geometry.dispose();m.material.dispose()}scene.remove(root);root=null}
 }
 function init(){
  const T=THREE
  display=new T.WebGLRenderer({canvas:canvas.value,antialias:true,alpha:true})
  display.setPixelRatio(Math.min(2,devicePixelRatio))
  scene=new T.Scene();cam=new T.OrthographicCamera(-4,4,4,-4,.1,80);cam.position.z=15
  scene.add(new T.HemisphereLight(0xe4f6ff,0x697689,1.35))
  for(const [x,y,z,p] of [[-5,6,4,2.1],[4,2,-3,3],[3,0,3,.6]]){
   const light=new T.DirectionalLight(0xf1fbff,p);light.position.set(x,y,z);scene.add(light)
  }
  observer=new ResizeObserver(fit)
 }
 async function show(id){
  clear();const version=token
  mode.value=id;zone.value='';deep.value=false;choices.value=[];status.value='Загружаем модель…'
  try{
   const r=await fetch('./atlas/'+id+'.bin')
   if(!r.ok)throw Error('mesh')
   const parts=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
   if(version!==token)return
   choices.value=[...new Set(parts.map(p=>p.zone).filter(x=>zones.has(x)))].sort()
   if(!display)init()
   const T=THREE
   await Promise.all([...new Set(parts.map(p=>p.tex))].map(async n=>{
    if(textures.has(n))return
    const map=await new T.TextureLoader().loadAsync('./atlas/map'+n+'.jpg')
    if(n)map.wrapS=T.RepeatWrapping
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    textures.set(n,map)
   }))
   if(version!==token)return
   cam.zoom=1;root=new T.Group();scene.add(root)
   for(const p of parts){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p.vertices.flat(),3));g.setIndex(p.faces.flat())
    if(p.normals)g.setAttribute('normal',new T.Float32BufferAttribute(p.normals.flat(),3));else g.computeVertexNormals()
    const geo=g.toNonIndexed();g.dispose()
    geo.setAttribute('uv',new T.Float32BufferAttribute(p.uv.flat(),2))
    const map=textures.get(p.tex)
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0012,roughness:.65,side:T.DoubleSide}))
    m.name=p.zone;m.userData.tone=p.tone;root.add(m)
   }
   status.value='';observer.observe(canvas.value);fit()
  }catch(e){
   if(version!==token)return
   status.value='3D недоступно. Выберите зону из списка.'
   if(!choices.value.length)choices.value=[...zones.keys()].sort()
   console.warn(e)
  }
 }
 function open(){selection.value=[];dialog.value.showModal();nextTick(()=>show(mode.value))}
 function down(e){if(!root)return;canvas.value.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,root.rotation.x,root.rotation.y]}
 function move(e){if(!drag)return;root.rotation.set(Math.max(-1,Math.min(1,drag[2]+(e.clientY-drag[1])*.007)),drag[3]+(e.clientX-drag[0])*.013,0);render()}
 function up(e){
  if(!drag)return
  const distance=Math.hypot(e.clientX-drag[0],e.clientY-drag[1]);drag=null
  if(distance>6)return
  const r=canvas.value.getBoundingClientRect(),ray=new THREE.Raycaster()
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
  zone.value=ray.intersectObjects(root.children.filter(m=>m.visible),false)[0]?.object.name||''
  render()
 }
 function choose(){
  if(!root)return
  if(deep.value&&!root.children.some(m=>m.visible&&m.name===zone.value))deep.value=false
  if(['Супинатор','Квадратный пронатор','Глубокий сгибатель пальцев'].includes(zone.value))deep.value=true
  root.rotation.set(0,['Спина','Ягодицы','Икры','Задняя поверхность бедра','Трицепс','Разгибатели пальцев','Разгибатели кисти','Сухожилия разгибателей'].includes(zone.value)?Math.PI:0,0)
  cam.zoom=1;fit()
 }
 function rotate(){if(root){root.rotation.y+=Math.PI;render()}}
 function zoom(factor){if(root){cam.zoom=Math.max(.85,Math.min(2.4,cam.zoom*factor));fit()}}
 function layer(){deep.value=!deep.value;zone.value='';render()}
 function apply(){dialog.value.close();applySelection()}
 return Vue.reactive({dialog,canvas,mode,zone,info,status,choices,deep,open,show,clear,down,move,up,choose,rotate,zoom,layer,apply,cancel:()=>drag=null})
}
