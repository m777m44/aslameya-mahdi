#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const source = ['assets/lessons.js', 'assets/exams.js', 'assets/unit2-pages.js']
  .map((file) => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
const data = JSON.parse(vm.runInNewContext(`${source}\nJSON.stringify({LESSONS,SUMMARY,MINISTRY,QUIZZES,FINAL_EXAM,UNIT2_PAGES})`));
const fail = (message) => { throw new Error(message); };
const lessonIds = new Set(data.LESSONS.map((lesson) => lesson.id));
if (lessonIds.size !== data.LESSONS.length) fail('Duplicate lesson IDs');
if (data.LESSONS.length !== 5) fail(`Expected 5 lessons, got ${data.LESSONS.length}`);
for (const lesson of data.LESSONS) {
  if (!data.QUIZZES[lesson.id]) fail(`Missing quiz for ${lesson.id}`);
  for (const block of lesson.blocks) {
    if (block.type === 'list' && (!Array.isArray(block.items) || !block.items.length)) {
      fail(`Empty list block in ${lesson.id}: ${block.t}`);
    }
  }
}
for (const [lessonId, questions] of Object.entries(data.QUIZZES)) {
  if (!lessonIds.has(lessonId)) fail(`Quiz references unknown lesson: ${lessonId}`);
  if (questions.length !== 8) fail(`Expected 8 questions for ${lessonId}, got ${questions.length}`);
  questions.forEach((question, index) => {
    const label = `${lessonId} question ${index + 1}`;
    if (!question.q || !question.exp) fail(`Missing prompt/explanation: ${label}`);
    if (!Array.isArray(question.opts) || question.opts.length !== 4) fail(`Expected 4 options: ${label}`);
    if (!Number.isInteger(question.c) || question.c < 0 || question.c > 3) fail(`Invalid correct answer: ${label}`);
  });
}
if (data.FINAL_EXAM.length !== 20) fail(`Expected 20 final questions, got ${data.FINAL_EXAM.length}`);
for (const [index, question] of data.FINAL_EXAM.entries()) {
  if (!question.q || !question.exp || !Array.isArray(question.opts) || question.opts.length !== 4 || !Number.isInteger(question.c) || question.c < 0 || question.c > 3) {
    fail(`Invalid final question ${index + 1}`);
  }
}
if (!data.MINISTRY.length || data.MINISTRY.some((item) => !item.q || !item.a)) fail('Invalid ministry question');
if (data.UNIT2_PAGES.length !== 26) fail(`Expected 26 book pages, got ${data.UNIT2_PAGES.length}`);
const expectedPages = {quran: 4, maryam: 8, hadith: 6, rights: 6, story: 2};
for (const [chapter, count] of Object.entries(expectedPages)) {
  const actual = data.UNIT2_PAGES.filter((page) => page.chapter === chapter).length;
  if (actual !== count) fail(`Expected ${count} pages in ${chapter}, got ${actual}`);
}
if (data.UNIT2_PAGES.some((page) => !page.text.trim())) fail('A textbook page is empty');
if (data.UNIT2_PAGES.some((page) => /(?:محاضرة\s*\([^)]*\).*التصوير الجديد|أ\.\s*محمد الجنائي|التصوير الجديد)/u.test(page.text))) {
  fail('Lecture branding or instructor credits were not removed from the textbook pages');
}
if (data.UNIT2_PAGES.some((page) => /[\u0000-\u0008\u000B\u000C\u000E-\u001Føþ¤©µ]/u.test(page.text))) {
  fail('A textbook page contains control characters or known text-layer/OCR mojibake');
}
if (data.UNIT2_PAGES.some((page) => page.chapter === 'cover')) fail('Cover metadata must not appear in the textbook reader');
for (const [index, page] of data.UNIT2_PAGES.entries()) {
  if (page.sourcePage !== index + 2) fail(`Textbook source page order is broken at index ${index}`);
  if (page.bookPage != null && page.bookPage !== page.sourcePage + 44) fail(`Unexpected printed page mapping at source page ${page.sourcePage}`);
}
console.log(`Content checks passed: ${data.LESSONS.length} lessons, ${data.MINISTRY.length} ministry questions, ${data.FINAL_EXAM.length} final questions, ${data.UNIT2_PAGES.length} textbook pages.`);
