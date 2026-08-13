const express = require("express");
const session = require("express-session");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "1234";

const dataDir = path.join(__dirname, "data");
const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(dataDir, {recursive:true});
fs.mkdirSync(uploadDir, {recursive:true});

const dbFile = path.join(dataDir, "site.json");
const defaults = {
  name:"Zahra",
  subtitle:"أنتِ أجمل حاجة حصلتلي ❤️",
  message:"وجودك في حياتي خلاني أشوف الدنيا بشكل أجمل. مهما كتبت، مش هقدر أوصف مكانتك عندي. بحبك يا Zahra ❤️",
  startDate:"",
  color:"#ed3d7a",
  video:"",
  audio:"",
  images:[]
};
if (!fs.existsSync(dbFile)) fs.writeFileSync(dbFile, JSON.stringify(defaults,null,2));

function getData(){ try{return {...defaults,...JSON.parse(fs.readFileSync(dbFile,"utf8"))}}catch(e){return {...defaults}} }
function saveData(d){fs.writeFileSync(dbFile,JSON.stringify(d,null,2))}

app.use(express.json({limit:"2mb"}));
app.use(express.urlencoded({extended:true}));
app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-secret",
  resave:false, saveUninitialized:false,
  cookie:{httpOnly:true, sameSite:"lax", secure: process.env.NODE_ENV==="production"}
}));
app.get("/", (req,res)=>res.sendFile(path.join(__dirname,"index.html")));
app.get("/admin.html", (req,res)=>res.sendFile(path.join(__dirname,"admin.html")));
for (const f of ["app.js","admin.js","style.css"]) {
  app.get("/"+f, (req,res)=>res.sendFile(path.join(__dirname,f)));
}
app.use("/uploads", express.static(uploadDir));

const storage = multer.diskStorage({
  destination:(req,file,cb)=>cb(null,uploadDir),
  filename:(req,file,cb)=>{
    const ext=path.extname(file.originalname).toLowerCase();
    cb(null, Date.now()+"-"+Math.random().toString(36).slice(2)+ext);
  }
});
const upload = multer({storage});

app.get("/api/site",(req,res)=>res.json(getData()));
app.post("/api/login",(req,res)=>{
  if(req.body.password===ADMIN_PASSWORD){req.session.admin=true;return res.json({ok:true})}
  res.status(401).json({ok:false,message:"كلمة المرور غير صحيحة"});
});
app.post("/api/logout",(req,res)=>{req.session.destroy(()=>res.json({ok:true}))});

function auth(req,res,next){if(req.session.admin)return next();res.status(401).json({ok:false,message:"غير مصرح"});}

app.post("/api/save", auth, (req,res)=>{
  const old=getData(), d={...old,...req.body};
  if(Array.isArray(d.images) && d.images.length>50)d.images=d.images.slice(0,50);
  saveData(d); res.json({ok:true,data:d});
});

app.post("/api/upload", auth, upload.single("file"), (req,res)=>{
  if(!req.file)return res.status(400).json({ok:false,message:"لم يتم اختيار ملف"});
  const url="/uploads/"+req.file.filename;
  res.json({ok:true,url});
});

app.listen(PORT,()=>console.log("Zahra site running on port "+PORT));
