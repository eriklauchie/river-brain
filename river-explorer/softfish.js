/* Software perspective fallback. Same model vertices, UV maps, joints, camera
 * and depth sorting as the hardware scene. No WebGL readbacks or dependencies. */
window.softFish=function softFish(canvas){
 'use strict';
 const T=window.THREE,ctx=canvas.getContext('2d',{alpha:true}),textures=new WeakMap();
 const {min,max,abs,ceil,floor}=Math;
 let width,height,image,rgba,depth,vertex=new Float32Array(16384),halfX,halfY,near,far;
 const vp=new T.Matrix4(),mvp=new T.Matrix4(),normalMatrix=new T.Matrix3();
 const key=new T.Vector3(-.33,.81,.51).normalize(),eye=new T.Vector3(),local=new T.Vector3();
 const frustum=new T.Frustum(),bound=new T.Sphere();
 function texture(map){
   if(!map?.image?.getContext)return null;
   const src=map.image;
   if(!textures.has(src))textures.set(src,{data:src.getContext('2d').getImageData(0,0,src.width,src.height).data,w:src.width,h:src.height});
   return textures.get(src)
 }
 function draw(mesh){
   if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.material?.visible)return;
   const geometry=mesh.geometry,{position,normal,uv,color}=geometry.attributes;
   if(!position||!geometry.index)return;
   if(!geometry.boundingSphere)geometry.computeBoundingSphere();
   bound.copy(geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
   if(!frustum.intersectsSphere(bound))return;
   const material=mesh.material,bed=!!material.isMeshLambertMaterial;
   const tex=uv&&texture(material.map),pixels=tex?tex.data:null,tw=tex?tex.w:0,th=tex?tex.h:0;
   const pos=position.array,norm=normal?.array,rgb=color?.array,st=uv?.array,indices=geometry.index.array;
   const r0=material.color.r*255,g0=material.color.g*255,b0=material.color.b*255;
   const cut=material.alphaTest*255;
   const M=mvp.multiplyMatrices(vp,mesh.matrixWorld).elements;
   // A local-space light vector avoids a world-space matrix per vertex.
   const N=normalMatrix.getNormalMatrix(mesh.matrixWorld).transpose();
   local.copy(key).applyMatrix3(N).normalize();
   const lx=local.x,ly=local.y,lz=local.z;
   local.copy(eye).applyMatrix3(N).normalize();
   const vx=local.x,vy=local.y,vz=local.z;
   if(vertex.length<position.count*8)vertex=new Float32Array(position.count*8+1024);
   const v=vertex;
   for(let j=0,p=0,k=0;j<position.count;j++,p+=3,k+=8){
     let x=pos[p],y=pos[p+1],z=pos[p+2];
     let w=x*M[3]+y*M[7]+z*M[11]+M[15];
     if(w<=near||w>far){v[k+2]=0;continue}
     let q=1/w;
     v[k]=halfX+(x*M[0]+y*M[4]+z*M[8]+M[12])*q*halfX;
     v[k+1]=halfY-(x*M[1]+y*M[5]+z*M[9]+M[13])*q*halfY;
     v[k+2]=q;
     let nx=norm?norm[p]:0,ny=norm?norm[p+1]:1,nz=norm?norm[p+2]:0;
     v[k+3]=nx*lx+ny*ly+nz*lz;
     v[k+4]=nx*vx+ny*vy+nz*vz;
     if(pixels){
       v[k+5]=st[j*2]*tw*q;
       v[k+6]=(1-st[j*2+1])*th*q
     }else{
       v[k+5]=rgb?rgb[p]*r0:r0;v[k+6]=rgb?rgb[p+1]*g0:g0;v[k+7]=rgb?rgb[p+2]*b0:b0
     }
   }
   // Sample centers, reciprocal-depth visibility, perspective-correct UVs.
   for(let i=0;i<indices.length;i+=3){
     const a=indices[i]*8,b=indices[i+1]*8,c=indices[i+2]*8;
     let qa=v[a+2],qb=v[b+2],qc=v[c+2];
     if(!qa||!qb||!qc)continue;
     let ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
     const x0=max(0,ceil(min(ax,bx,cx))),x1=min(width-1,floor(max(ax,bx,cx)));
     if(x0>x1)continue;
     const y0=max(0,ceil(min(ay,by,cy))),y1=min(height-1,floor(max(ay,by,cy)));
     if(y0>y1)continue;
     const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
     if(abs(det)<.00005||det>0&&material.side===T.FrontSide)continue;
     const inv=1/det,dx=(by-cy)*inv,dy=(cx-bx)*inv,ex=(cy-ay)*inv,ey=(ax-cx)*inv;
     const sign=det>0?-1:1;
     let l0=(x0-cx)*dx+(y0-cy)*dy,m0=(x0-cx)*ex+(y0-cy)*ey;
     for(let y=y0;y<=y1;y++,l0+=dy,m0+=ey){
       let l=l0,m=m0,j=y*width+x0;
       for(let x=x0;x<=x1;x++,l+=dx,m+=ex,j++){
         if(l<-.000001||m<-.000001||l+m>1.000001)continue;
         let n=1-l-m,q=l*qa+m*qb+n*qc;
         if(q<=depth[j])continue;
         let u=v[a+5]*l+v[b+5]*m+v[c+5]*n;
         let h=v[a+6]*l+v[b+6]*m+v[c+6]*n;
         let r,g,bv;
         if(pixels){
           const o=4*(min(tw-1,max(0,(u/q)|0))+tw*min(th-1,max(0,(h/q)|0)));
           if(pixels[o+3]<cut)continue;
           r=pixels[o];g=pixels[o+1];bv=pixels[o+2]
         }else{r=u;g=h;bv=v[a+7]*l+v[b+7]*m+v[c+7]*n}
         let direct=max(0,sign*(v[a+3]*l+v[b+3]*m+v[c+3]*n));
         let facing=abs(v[a+4]*l+v[b+4]*m+v[c+4]*n);
         let shine=direct**4*(bed?4:24);
         let light=.68+.74*direct;
         let rim=(1-facing)*(1-facing)*(bed?4:20);
         let fog=min(.91,max(.006,(1/q-3)*(bed?.054:.014)));
         if(bed){
           const hash=Math.imul(x^Math.imul(y,1037),14771261);
           light=.51+.61*direct+.15*((hash>>>8&255)/255-.5)
         }
         light*=1-fog;
         let k=j*4;
         rgba[k]=r*light+shine+rim*.45+fog*24;
         rgba[k+1]=g*light+shine+rim*.86+fog*81;
         rgba[k+2]=bv*light+shine+rim+fog*77;
         rgba[k+3]=255;depth[j]=q
       }
     }
   }
 }
 function render(groups,camera,under){
   if(canvas.width!==width||canvas.height!==height){
     width=canvas.width;height=canvas.height;
     if(!width||!height)return;
     image=ctx.createImageData(width,height);rgba=image.data;
     halfX=width*.5-.5;halfY=height*.5-.5;depth=new Float32Array(width*height)
   }
   if(!width||!height)return;
   if(under&&under.length===depth.length)depth.set(under);else depth.fill(0);
   rgba.fill(0);
   vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   frustum.setFromProjectionMatrix(vp);
   eye.setFromMatrixColumn(camera.matrixWorld,2).normalize();
   near=camera.near;far=camera.far;
   if(Array.isArray(groups)){for(let g of groups)if(g?.visible)g.traverseVisible(draw)}
   else groups?.traverseVisible(draw);
   ctx.putImageData(image,0,0);
   return depth
 }
 return {render}
};
