import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "_pages_dist");

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.cpSync(src, dest, { recursive: true, force: true });
}

function copyFileSafe(srcRel, destRel) {
  const src = path.join(root, srcRel);
  const dest = path.join(outDir, destRel);
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, "assets"), { recursive: true });

copyRecursive(path.join(root, "website"), path.join(outDir, "website"));
copyRecursive(path.join(root, "admin-portal"), path.join(outDir, "admin-portal"));
copyRecursive(path.join(root, "ios-app"), path.join(outDir, "ios-app"));
copyRecursive(path.join(root, "legal"), path.join(outDir, "legal"));
copyRecursive(path.join(root, "links"), path.join(outDir, "links"));
copyRecursive(path.join(root, "services"), path.join(outDir, "services"));
copyRecursive(path.join(root, "guides"), path.join(outDir, "guides"));
copyRecursive(path.join(root, "tools"), path.join(outDir, "tools"));
copyRecursive(path.join(root, "profile"), path.join(outDir, "profile"));
copyRecursive(path.join(root, "careers"), path.join(outDir, "careers"));
if (fs.existsSync(path.join(root, "invoice"))) {
  copyRecursive(path.join(root, "invoice"), path.join(outDir, "invoice"));
  copyFileSafe("admin-portal/icon-192.png", "invoice/icon-192.png");
  copyFileSafe("admin-portal/icon-512.png", "invoice/icon-512.png");
  copyFileSafe("admin-portal/apple-touch-icon.png", "invoice/apple-touch-icon.png");
}
copyRecursive(path.join(root, "whatsapp-catalog"), path.join(outDir, "whatsapp-catalog"));
const catalogImgDest = path.join(outDir, "whatsapp-catalog/images");
fs.mkdirSync(catalogImgDest, { recursive: true });
const srcAssetsDir = path.join(root, "src/assets/images");
if (fs.existsSync(srcAssetsDir)) {
  for (const name of fs.readdirSync(srcAssetsDir)) {
    if ((name.startsWith("mila_") && name.endsWith(".jpg")) || name.endsWith(".mp4") || name.endsWith(".pdf")) {
      fs.copyFileSync(path.join(srcAssetsDir, name), path.join(catalogImgDest, name));
    }
  }
}
copyFileSafe("index.html", "index.html");
copyFileSafe("website/app-download.html", "app/index.html");
copyFileSafe("robots.txt", "robots.txt");
copyFileSafe("sitemap.xml", "sitemap.xml");
copyFileSafe("sitemap.html", "sitemap.html");
copyFileSafe("llms.txt", "llms.txt");
copyFileSafe("CNAME", "CNAME");

const imageCopies = [
  ["app/src/main/res/drawable/ic_launcher_crest_1795637231719.jpg", "assets/mila-crest.jpg"],
  ["app/src/main/res/drawable/img_hero_hotel_1795637232836.jpg", "assets/hero-hotel.jpg"],
  ["app/src/main/res/drawable/img_mixology_bar_1795637233060.jpg", "assets/mixology-bar.jpg"],
  ["app/src/main/res/drawable/img_fine_dining_1795637233362.jpg", "assets/fine-dining.jpg"],
  ["app/src/main/res/drawable/img_palace_resort_1795637233184.jpg", "assets/palace-resort.jpg"],
  ["app/src/main/res/drawable/img_concept_design_1795638557169.jpg", "assets/concept-design.jpg"],
  ["app/src/main/res/drawable/img_executive_recruitment_1795638556883.jpg", "assets/executive-recruitment.jpg"],
  ["app/src/main/res/drawable/img_hospitality_training_1795638556708.jpg", "assets/hospitality-training.jpg"],
  ["app/src/main/res/drawable/img_management_solutions_1795638555350.jpg", "assets/management-solutions.jpg"],
  ["app/src/main/res/drawable/img_mixology_bar_1795637233060.jpg", "ios-app/mixology-bar.jpg"],
  ["app/src/main/res/drawable/img_retention_hospitality_team.jpg", "assets/retention-hospitality-team.jpg"],
  ["app/src/main/res/drawable/img_retention_hospitality_team.jpg", "ios-app/retention-hospitality-team.jpg"],
  ["app/src/main/res/drawable/img_mixology_bar_1795637233060.jpg", "admin-portal/mixology-bar.jpg"],
  ["app/src/main/res/drawable/img_hero_hotel_1795637232836.jpg", "admin-portal/hero-hotel.jpg"]
];

for (const [srcRel, destRel] of imageCopies) {
  copyFileSafe(srcRel, destRel);
}

fs.writeFileSync(path.join(outDir, ".nojekyll"), "");

const publicCfg = {
  supabaseUrl: String(process.env.SUPABASE_URL || "").trim(),
  supabaseAnonKey: String(process.env.SUPABASE_ANON_KEY || "").trim()
};

const writeCfg = (relPath, globalName) => {
  const dest = path.join(outDir, relPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, `window.${globalName} = ${JSON.stringify(publicCfg, null, 2)};\n`);
};

writeCfg("website/config.js", "MILA_SITE_CONFIG");
writeCfg("admin-portal/config.js", "MILA_ADMIN_CONFIG");
writeCfg("ios-app/config.js", "MILA_IOS_CONFIG");

const securityHeadersFile = [
  "/*",
  "  X-Content-Type-Options: nosniff",
  "  X-Frame-Options: SAMEORIGIN",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
  "  Strict-Transport-Security: max-age=31536000; includeSubDomains",
  "",
  "/admin-portal/*",
  "  X-Frame-Options: DENY",
  "  Referrer-Policy: no-referrer",
  "  X-Robots-Tag: noindex, nofollow, noarchive",
  ""
].join("\n");
fs.writeFileSync(path.join(outDir, "_headers"), securityHeadersFile);

console.log("Built MILA web bundle at _pages_dist");
