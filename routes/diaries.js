const express = require('express');
const mongoose = require('mongoose');
const Diary = require('../models/Diary');

const router = express.Router();

const MOODS = ['😊', '😢', '😡', '😴', '🤩', '😐'];

// 잘못된 id(ObjectId 형식이 아님)로 접근하는 경우를 걸러낸다.
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const notFound = (res) =>
  res.status(404).render('error', { title: '404', message: '해당 일기를 찾을 수 없습니다.' });

// 홈 → 일기 목록
router.get('/', (req, res) => res.redirect('/diaries'));

// [READ] 일기 목록
router.get('/diaries', async (req, res, next) => {
  try {
    const diaries = await Diary.find().sort({ createdAt: -1 });
    res.render('index', { title: '일기 목록', diaries });
  } catch (err) {
    next(err);
  }
});

// 일기 쓰기 화면
router.get('/diaries/new', (req, res) => {
  res.render('new', { title: '일기 쓰기', moods: MOODS, error: null, diary: {} });
});

// [CREATE] 일기 저장
router.post('/diaries', async (req, res, next) => {
  try {
    const { title, content, mood } = req.body;
    await Diary.create({ title, content, mood });
    res.redirect('/diaries');
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res
        .status(400)
        .render('new', { title: '일기 쓰기', moods: MOODS, error: '제목과 내용을 입력해 주세요.', diary: req.body });
    }
    next(err);
  }
});

// [READ] 일기 상세
router.get('/diaries/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return notFound(res);
    const diary = await Diary.findById(req.params.id);
    if (!diary) return notFound(res);
    res.render('show', { title: diary.title, diary });
  } catch (err) {
    next(err);
  }
});

// 일기 수정 화면
router.get('/diaries/:id/edit', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return notFound(res);
    const diary = await Diary.findById(req.params.id);
    if (!diary) return notFound(res);
    res.render('edit', { title: '일기 수정', diary, moods: MOODS, error: null });
  } catch (err) {
    next(err);
  }
});

// [UPDATE] 일기 수정 저장
router.put('/diaries/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return notFound(res);
    const { title, content, mood } = req.body;
    const diary = await Diary.findByIdAndUpdate(
      req.params.id,
      { title, content, mood },
      { new: true, runValidators: true }
    );
    if (!diary) return notFound(res);
    res.redirect(`/diaries/${diary._id}`);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).render('edit', {
        title: '일기 수정',
        diary: { _id: req.params.id, ...req.body },
        moods: MOODS,
        error: '제목과 내용을 입력해 주세요.',
      });
    }
    next(err);
  }
});

// [DELETE] 일기 삭제
router.delete('/diaries/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return notFound(res);
    await Diary.findByIdAndDelete(req.params.id);
    res.redirect('/diaries');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
