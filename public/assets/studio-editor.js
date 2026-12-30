const file=document.querySelector("#media-file");
if(file){
 const output=document.querySelector('input[name="encoded"]'),button=document.querySelector("#media-upload"),message=document.querySelector("#media-message");
 let sequence=0;
 file.addEventListener("change",async()=>{
  const count=++sequence;button.disabled=true;output.value="";const current=file.files[0];if(!current){message.textContent="Choose an image.";return;}
  if(current.size>1048576||!["image/png","image/jpeg","image/webp"].includes(current.type)){message.textContent="Choose a PNG, JPEG or WebP no larger than 1 MiB.";return;}
  try{
   const bytes=new Uint8Array(await current.arrayBuffer());let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
   if(count!==sequence)return;output.value=btoa(binary);button.disabled=false;message.textContent="Ready to upload ("+Math.ceil(current.size/1024)+" KiB).";
  }catch{message.textContent="Could not read the image.";}
 });
}
const textarea=document.querySelector("#studio-body");
const formats={bold:["**","**","text"],italic:["*","*","text"],heading:["\n## ","\n","Heading"],list:["\n- ","\n","Item"],quote:["\n> ","\n","Quote"],code:["\n```\n","\n```\n","Code"],link:["[","](/wiki/ex-materia/article)","Link text"],image:["![","](/media/PASTE-IMAGE-ID)","Image description"]};
document.querySelectorAll("[data-format]").forEach(button=>button.addEventListener("click",()=>{
 if(!textarea)return;const f=formats[button.dataset.format];if(!f)return;
 const start=textarea.selectionStart,end=textarea.selectionEnd,text=textarea.value.slice(start,end)||f[2],replacement=f[0]+text+f[1];
 if(textarea.value.length-end+start+replacement.length>textarea.maxLength)return;textarea.setRangeText(replacement,start,end,"end");textarea.focus();textarea.setSelectionRange(start+f[0].length,start+f[0].length+text.length);
}));
document.querySelectorAll("form").forEach(form=>form.addEventListener("submit",event=>{
 const confirmText=event.submitter?.dataset.confirm;
 if(confirmText&&!window.confirm(confirmText))event.preventDefault();
}));
if(location.hash==="#preview")document.querySelector("#preview")?.scrollIntoView();
