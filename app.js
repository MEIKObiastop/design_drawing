// app.js
const express = require("express");
const path = require("path");
const app = express();
const router = require("./routes/router.js"); // ルーター読み込み
const port = process.env.PORT || 3000;

// pugテンプレートの設定
app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));

// POSTデータ処理の準備（今後使うかもしれない）
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// アクセスログ
app.use((req, res, next) => {
  console.log(`${req.method} at ${req.path}`);
  next();
});

// ルーティング
app.use(router);

// static配下を公開
app.use(express.static(path.join(__dirname, "static")));

// 404ページ
app.use((req, res) => {
  res.status(404).render("404");
});

// サーバー起動
app.listen(port, () => {
  console.log(`app running: http://localhost:${port}`);
});