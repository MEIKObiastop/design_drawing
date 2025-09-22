const router = require("express").Router();
const path = require("path");
const fs = require("fs");

// パーツ画像の一覧を返す関数
function getImages(folder) {
  try {
    const folderPath = path.join(__dirname, "..", "static", "img", folder);
    return fs.readdirSync(folderPath)
      .filter(file => /\.(png|jpe?g|gif)$/i.test(file))
      .sort() // ファイル名順で安定化
      .map(file => `/img/${folder}/${file}`);
  } catch (err) {
    console.error(`Failed to read images from ${folder}:`, err);
    return [];
  }
}


router.get("/", (req, res) => {
  // 各カテゴリの画像リスト
  const collars = getImages("collar");
  const sleeves = getImages("sleeve");
  const bottoms = getImages("bottom");

  // ベースボディ
  const body = "/img/body.png";  

  res.render("index", { 
    body: body, 
    collars: collars, 
    sleeves: sleeves, 
    bottoms: bottoms 
  });
});

module.exports = router;