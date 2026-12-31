const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict"),{test}=require("node:test");
const root=path.resolve(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const html=read("index.html");
function listJs(dir){
 return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>{
  const relative=path.posix.join(dir,e.name);
  return e.isDirectory()?listJs(relative):e.isFile()&&e.name.endsWith(".js")?[relative]:[];
 });
}
function assertLocalAsset(name){
 const relative=name.split(/[?#]/)[0];
 assert(!relative.includes("..")&&!/^(?:[a-z]+:|\/)/i.test(relative),"unexpected asset URL "+name);
 let current=root;
 for(const part of relative.split("/")){
  assert(fs.readdirSync(current).includes(part),"missing or case-mismatched asset "+relative);
  current=path.join(current,part);
 }
 assert(fs.statSync(current).isFile(),"not a file "+relative);
}
test("classic scripts and inline game code compile",()=>{
 for(const name of ["audio.js",...listJs("assets")])new vm.Script(read(name),{filename:name});
 const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
 assert(scripts.some(m=>m[1].trim().length>1000));
 for(const [i,s] of scripts.entries())if(s[1].trim())new vm.Script(s[1],{filename:"index.html:inline:"+i});
});
test("literal deployed asset URLs exist with exact case",()=>{
 const sources=[html,read("audio.js"),...listJs("assets").map(read)];
 const names=new Set([...html.matchAll(/<script\s+src=["']([^"']+)["']/gi)].map(m=>m[1]));
 names.add("ibojigen_sprite_atlas.webp");
 for(const src of sources){
  for(const m of src.matchAll(/(?:["']|url\()\s*((?:assets\/|ibojigen_sprite_atlas\.)[a-zA-Z0-9_./-]+\.(?:js|png|webp|svg|ogg|woff2|json)(?:\?[^"'()\s]+)?)(?=["')])/gi))names.add(m[1]);
 }
 // The spell icon URLs are constructed from their names at runtime.
 for(const name of ["barrier","dash","unko"])names.add("assets/spell-"+name+".svg");
 assert(names.size>=20,"too few asset references checked");
 for(const name of names)assertLocalAsset(name);
});
test("README and game UI report the same version",()=>{
 const version=html.match(/<title>[^<]*?(v\d+\.\d+)/)?.[1];
 assert(version);
 assert(read("README.md").split(/\r?\n/)[0].includes(version));
 assert(html.includes(version+"<small>"));
});
