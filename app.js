require('dotenv').config();

const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const methodOverride = require('method-override');
const diaryRoutes = require('./routes/diaries');

const app = express();

// ---------- 뷰 엔진 / 미들웨어 ----------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true })); // <form> 데이터(req.body) 해석
app.use(methodOverride('_method'));              // ?_method=PUT / DELETE 지원
app.use(express.static(path.join(__dirname, 'public')));

// ---------- MongoDB 연결 ----------
// DB 주소는 코드에 쓰지 않고 환경변수(MONGODB_URI)에서만 읽는다.
// Vercel(서버리스)에서는 요청마다 함수가 새로 실행될 수 있어서 연결을 재사용(캐시)한다.
const cache = global._mongooseCache || (global._mongooseCache = { conn: null, promise: null });

async function connectDB() {
  if (cache.conn) return cache.conn;

  if (!process.env.MONGODB_URI) {
    throw new Error('환경변수 MONGODB_URI 가 설정되지 않았습니다.');
  }
  if (!cache.promise) {
    cache.promise = mongoose.connect(process.env.MONGODB_URI).then((m) => m);
  }
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null; // 실패하면 다음 요청에서 다시 시도
    throw err;
  }
  return cache.conn;
}

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// ---------- 라우트 ----------
app.use('/', diaryRoutes);

// ---------- 404 / 에러 처리 ----------
app.use((req, res) => {
  res.status(404).render('error', { title: '404', message: '페이지를 찾을 수 없습니다.' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { title: '오류', message: '서버 오류가 발생했습니다.' });
});

// ---------- 서버 시작 ----------
// 로컬: node app.js 로 직접 실행할 때만 listen. Vercel은 export 된 app 을 사용한다.
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
}

module.exports = app;
